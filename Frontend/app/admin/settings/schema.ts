import {
  Building2,
  HandHeart,
  Home,
  Info,
  LayoutList,
  ListChecks,
  Mail,
  Menu,
  Palette,
  Phone,
  Scale,
  Search,
  Share2,
  ShieldCheck,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

/** Description d'un champ de formulaire des paramètres. */
export interface Champ {
  /** Chemin de la valeur, par exemple `hero.bouton1.texte`. */
  cle: string;
  label: string;
  type?:
    | "texte"
    | "zone"
    | "email"
    | "url"
    | "nombre"
    | "motdepasse"
    | "bascule"
    | "choix"
    | "couleur"
    | "icone"
    | "image"
    | "liste";
  aide?: string;
  placeholder?: string;
  /** Occupe toute la largeur de la grille. */
  large?: boolean;
  requis?: boolean;
  min?: number;
  max?: number;
  lignes?: number;
  options?: { valeur: string; label: string }[];
  /** Champs d'un élément de liste. */
  champs?: Champ[];
  /** Champ servant de titre à un élément de liste. */
  titre?: string;
  /** Élément ajouté ; absent, la liste a un contenu fixe (ordre seulement). */
  nouveau?: Record<string, unknown>;
  ajouter?: string;
}

export interface Groupe {
  titre: string;
  description?: string;
  champs: Champ[];
}

export interface SectionParametres {
  cle: string;
  label: string;
  description: string;
  icone: LucideIcon;
  /** Page du site où voir le résultat. */
  page?: string;
  groupes: Groupe[];
}

const titreTexte = (prefixe: string): Champ[] => [
  { cle: `${prefixe}.titre`, label: "Titre", large: true },
  { cle: `${prefixe}.texte`, label: "Texte", type: "zone", lignes: 3 },
];

const bouton = (prefixe: string, label: string): Champ[] => [
  { cle: `${prefixe}.texte`, label },
  {
    cle: `${prefixe}.lien`,
    label: "Lien de ce bouton",
    placeholder: "/a-propos",
  },
];

const listeLiens = (cle: string, label: string): Champ => ({
  cle,
  label,
  type: "liste",
  titre: "nom",
  ajouter: "Ajouter un lien",
  nouveau: { nom: "", lien: "/", visible: true },
  champs: [
    { cle: "nom", label: "Texte", requis: true },
    {
      cle: "lien",
      label: "Adresse",
      requis: true,
      placeholder: "/page ou https://…",
    },
    { cle: "visible", label: "Afficher ce lien", type: "bascule" },
  ],
});

const PAGES: [string, string][] = [
  ["evenements", "Événements"],
  ["blog", "Blog"],
  ["galerie", "Galerie"],
  ["priere", "Table de prière"],
  ["temoignages", "Témoignages"],
  ["fichiers", "Fichiers"],
  ["rendezvous", "Rendez-vous"],
  ["contact", "Contact"],
  ["identite", "Soumission d'identité"],
  ["recherche", "Recherche"],
];

export const SECTIONS: { label: string; sections: SectionParametres[] }[] = [
  {
    label: "Identité",
    sections: [
      {
        cle: "identite",
        label: "Nom et logo",
        description: "Utilisés dans l'en-tête, le pied de page, les emails et les rapports.",
        icone: Building2,
        page: "/",
        groupes: [
          {
            titre: "Identité du site",
            champs: [
              { cle: "nom", label: "Nom", requis: true },
              { cle: "slogan", label: "Slogan" },
              {
                cle: "logo",
                label: "Logo",
                type: "image",
                aide: "PNG à fond transparent, carré de préférence. Vide : logo d'origine.",
              },
            ],
          },
          {
            titre: "Pied de page",
            champs: [
              { cle: "presentation", label: "Présentation", type: "zone", lignes: 4 },
              { cle: "droits", label: "Mention de droits", large: true },
            ],
          },
        ],
      },
      {
        cle: "contact",
        label: "Coordonnées",
        description: "Adresse, téléphone, email et horaires affichés partout sur le site.",
        icone: Phone,
        page: "/contact",
        groupes: [
          {
            titre: "Joindre le groupe",
            champs: [
              { cle: "telephone", label: "Téléphone", placeholder: "+243 …" },
              { cle: "email", label: "Email", type: "email" },
              { cle: "adresse", label: "Adresse", type: "zone", lignes: 2 },
            ],
          },
          {
            titre: "Horaires",
            champs: [
              {
                cle: "horaires",
                label: "Horaires",
                type: "liste",
                titre: "jour",
                ajouter: "Ajouter un horaire",
                nouveau: { jour: "", heures: "" },
                champs: [
                  { cle: "jour", label: "Jours", requis: true },
                  { cle: "heures", label: "Heures", requis: true },
                ],
              },
            ],
          },
          {
            titre: "Carte",
            champs: [
              {
                cle: "carte",
                label: "Adresse de la carte Google Maps",
                type: "url",
                large: true,
                aide: "Dans Google Maps : Partager, Intégrer une carte, puis copiez l'adresse entre guillemets après src.",
              },
            ],
          },
        ],
      },
      {
        cle: "reseaux",
        label: "Réseaux sociaux",
        description: "Un réseau sans adresse n'est pas affiché.",
        icone: Share2,
        page: "/",
        groupes: [
          {
            titre: "Comptes",
            champs: (
              [
                ["facebook", "Facebook"],
                ["instagram", "Instagram"],
                ["youtube", "YouTube"],
                ["x", "X (Twitter)"],
                ["tiktok", "TikTok"],
                ["whatsapp", "WhatsApp"],
              ] as const
            ).map(([cle, label]) => ({
              cle,
              label,
              type: "url" as const,
              placeholder: "https://…",
            })),
          },
        ],
      },
      {
        cle: "apparence",
        label: "Apparence",
        description: "Couleur principale, arrondi des blocs et thème proposé aux visiteurs.",
        icone: Palette,
        page: "/",
        groupes: [
          {
            titre: "Couleurs",
            description:
              "La couleur du texte sur les boutons s'adapte seule pour rester lisible.",
            champs: [
              { cle: "couleurClair", label: "Couleur principale, thème clair", type: "couleur" },
              {
                cle: "couleurSombre",
                label: "Couleur principale, thème sombre",
                type: "couleur",
                aide: "Vide : une version plus claire est calculée.",
              },
            ],
          },
          {
            titre: "Forme et thème",
            champs: [
              {
                cle: "arrondi",
                label: "Arrondi des angles (pixels)",
                type: "nombre",
                min: 0,
                max: 24,
              },
              {
                cle: "theme",
                label: "Thème à la première visite",
                type: "choix",
                options: [
                  { valeur: "systeme", label: "Celui de l'appareil" },
                  { valeur: "clair", label: "Clair" },
                  { valeur: "sombre", label: "Sombre" },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  {
    label: "Contenu du site",
    sections: [
      {
        cle: "accueil",
        label: "Page d'accueil",
        description: "Carrousel, ordre des blocs et textes de la page d'accueil.",
        icone: Home,
        page: "/",
        groupes: [
          {
            titre: "Ordre des blocs",
            description: "Déplacez un bloc ou masquez-le.",
            champs: [
              {
                cle: "sections",
                label: "Blocs",
                type: "liste",
                titre: "nom",
                champs: [
                  { cle: "visible", label: "Afficher ce bloc", type: "bascule" },
                ],
              },
            ],
          },
          {
            titre: "Carrousel : textes et boutons",
            champs: [
              ...titreTexte("hero"),
              ...bouton("hero.bouton1", "Premier bouton"),
              ...bouton("hero.bouton2", "Second bouton"),
              {
                cle: "hero.duree",
                label: "Durée d'une image (secondes)",
                type: "nombre",
                min: 3,
                max: 60,
              },
              {
                cle: "hero.assombrir",
                label: "Assombrir les images (%)",
                type: "nombre",
                min: 0,
                max: 90,
                aide: "Garde le texte lisible. En dessous de 40, vérifiez sur une image claire.",
              },
            ],
          },
          {
            titre: "Carrousel : images",
            champs: [
              {
                cle: "hero.images",
                label: "Images",
                type: "liste",
                titre: "texte",
                ajouter: "Ajouter une image",
                nouveau: { image: "", texte: "" },
                champs: [
                  {
                    cle: "image",
                    label: "Image",
                    type: "image",
                    aide: "Format paysage, 1920 pixels de large ou plus.",
                  },
                  {
                    cle: "texte",
                    label: "Description de l'image",
                    aide: "Lue aux personnes malvoyantes.",
                    large: true,
                  },
                ],
              },
            ],
          },
          {
            titre: "À la une",
            champs: [
              { cle: "alaune.surtitre", label: "Surtitre", large: true },
              ...titreTexte("alaune"),
            ],
          },
          {
            titre: "Table de prière",
            champs: [
              { cle: "priere.surtitre", label: "Surtitre" },
              { cle: "priere.bouton", label: "Bouton" },
              ...titreTexte("priere"),
            ],
          },
          {
            titre: "Galerie",
            champs: [
              { cle: "galerie.surtitre", label: "Surtitre", large: true },
              ...titreTexte("galerie"),
            ],
          },
          {
            titre: "À propos de nous",
            champs: [
              {
                cle: "apropos.image",
                label: "Image",
                type: "image",
                aide: "Vide : image d'origine.",
              },
              ...titreTexte("apropos"),
              { cle: "apropos.missionTitre", label: "Titre de la mission", large: true },
              { cle: "apropos.mission", label: "Mission", type: "zone", lignes: 3 },
              { cle: "apropos.visionTitre", label: "Titre de la vision", large: true },
              { cle: "apropos.vision", label: "Vision", type: "zone", lignes: 3 },
              { cle: "apropos.bouton", label: "Bouton" },
            ],
          },
          {
            titre: "Témoignages",
            champs: [
              ...titreTexte("temoignages"),
              { cle: "temoignages.bouton", label: "Bouton" },
            ],
          },
          {
            titre: "Newsletter",
            champs: [
              ...titreTexte("newsletter"),
              { cle: "newsletter.mention", label: "Mention sous le formulaire", large: true },
            ],
          },
          { titre: "Contact", champs: titreTexte("contact") },
        ],
      },
      {
        cle: "navigation",
        label: "Menus",
        description: "Liens de l'en-tête et du pied de page.",
        icone: Menu,
        page: "/",
        groupes: [
          { titre: "Menu principal", champs: [listeLiens("liens", "Liens")] },
          {
            titre: "Bouton de don",
            champs: [
              { cle: "boutonDon", label: "Afficher le bouton", type: "bascule" },
              { cle: "texteDon", label: "Texte du bouton" },
            ],
          },
          {
            titre: "Pied de page",
            champs: [listeLiens("liensPied", "Liens")],
          },
        ],
      },
      {
        cle: "apropos",
        label: "Page À propos",
        description: "Histoire, valeurs et départements.",
        icone: Info,
        page: "/a-propos",
        groupes: [
          {
            titre: "En-tête",
            champs: [
              { cle: "titre", label: "Titre", large: true },
              { cle: "introduction", label: "Introduction", type: "zone", lignes: 2 },
            ],
          },
          {
            titre: "Histoire",
            champs: [
              { cle: "histoireTitre", label: "Titre", large: true },
              {
                cle: "histoire",
                label: "Texte",
                type: "zone",
                lignes: 10,
                aide: "Une ligne vide sépare deux paragraphes.",
              },
            ],
          },
          {
            titre: "Valeurs",
            champs: [
              { cle: "valeursTitre", label: "Titre" },
              { cle: "valeursTexte", label: "Sous-titre" },
              {
                cle: "valeurs",
                label: "Valeurs",
                type: "liste",
                titre: "titre",
                ajouter: "Ajouter une valeur",
                nouveau: { icone: "heart", titre: "", texte: "" },
                champs: [
                  { cle: "titre", label: "Titre", requis: true },
                  { cle: "icone", label: "Icône", type: "icone" },
                  { cle: "texte", label: "Texte", type: "zone", lignes: 2 },
                ],
              },
            ],
          },
          {
            titre: "Départements",
            champs: [
              { cle: "departementsTitre", label: "Titre", large: true },
              { cle: "departementsTexte", label: "Sous-titre", type: "zone", lignes: 2 },
              {
                cle: "departements",
                label: "Départements",
                type: "liste",
                titre: "nom",
                ajouter: "Ajouter un département",
                nouveau: { nom: "", icone: "users", description: "", services: [] },
                champs: [
                  { cle: "nom", label: "Nom", requis: true },
                  { cle: "icone", label: "Icône", type: "icone" },
                  { cle: "description", label: "Description", type: "zone", lignes: 4 },
                  {
                    cle: "services",
                    label: "Services de ce département",
                    type: "liste",
                    titre: "nom",
                    ajouter: "Ajouter un service",
                    nouveau: { nom: "", icone: "star", description: "" },
                    champs: [
                      { cle: "nom", label: "Nom", requis: true },
                      { cle: "icone", label: "Icône", type: "icone" },
                      { cle: "description", label: "Description", type: "zone", lignes: 3 },
                    ],
                  },
                ],
              },
            ],
          },
          {
            titre: "Mission",
            champs: [
              { cle: "missionTitre", label: "Titre", large: true },
              { cle: "mission", label: "Texte", type: "zone", lignes: 4 },
            ],
          },
        ],
      },
      {
        cle: "services",
        label: "Page Services",
        description: "Services proposés et leurs horaires.",
        icone: Sparkles,
        page: "/services",
        groupes: [
          {
            titre: "En-tête",
            champs: [
              { cle: "titre", label: "Titre", large: true },
              { cle: "introduction", label: "Introduction", type: "zone", lignes: 2 },
            ],
          },
          {
            titre: "Services",
            champs: [
              {
                cle: "elements",
                label: "Services",
                type: "liste",
                titre: "titre",
                ajouter: "Ajouter un service",
                nouveau: { icone: "heart", titre: "", description: "", horaire: "" },
                champs: [
                  { cle: "titre", label: "Nom", requis: true },
                  { cle: "icone", label: "Icône", type: "icone" },
                  { cle: "description", label: "Description", type: "zone", lignes: 3 },
                  { cle: "horaire", label: "Horaire", large: true },
                ],
              },
            ],
          },
          {
            titre: "Appel à contact",
            champs: [
              { cle: "appelTitre", label: "Titre", large: true },
              { cle: "appelTexte", label: "Texte", type: "zone", lignes: 2 },
              { cle: "appelBouton", label: "Bouton" },
            ],
          },
        ],
      },
      {
        cle: "pages",
        label: "Titres des pages",
        description: "Titre et introduction des autres pages du site.",
        icone: LayoutList,
        groupes: PAGES.map(([cle, titre]) => ({
          titre,
          champs: titreTexte(cle),
        })),
      },
      {
        cle: "don",
        label: "Page Don",
        description: "Textes et moyens de paiement.",
        icone: HandHeart,
        page: "/don",
        groupes: [
          {
            titre: "Textes",
            champs: [
              { cle: "titre", label: "Titre", large: true },
              { cle: "texte", label: "Texte", type: "zone", lignes: 3 },
              { cle: "remerciement", label: "Remerciement", type: "zone", lignes: 3 },
            ],
          },
          {
            titre: "Mobile Money",
            champs: [
              {
                cle: "mobileMoney",
                label: "Numéros",
                type: "liste",
                titre: "operateur",
                ajouter: "Ajouter un numéro",
                nouveau: { operateur: "", numero: "" },
                champs: [
                  { cle: "operateur", label: "Opérateur", requis: true },
                  { cle: "numero", label: "Numéro", requis: true },
                ],
              },
            ],
          },
          {
            titre: "Virement bancaire",
            champs: [
              {
                cle: "banque",
                label: "Coordonnées bancaires",
                type: "liste",
                titre: "libelle",
                ajouter: "Ajouter une ligne",
                nouveau: { libelle: "", valeur: "" },
                champs: [
                  { cle: "libelle", label: "Intitulé", requis: true },
                  { cle: "valeur", label: "Valeur", requis: true },
                ],
              },
            ],
          },
          {
            titre: "Carte bancaire",
            champs: [
              { cle: "carte", label: "Message affiché", type: "zone", lignes: 3 },
            ],
          },
        ],
      },
      {
        cle: "legal",
        label: "Pages légales",
        description: "Mentions légales et politique de confidentialité.",
        icone: Scale,
        page: "/mentions-legales",
        groupes: [
          {
            titre: "Mentions légales",
            description: "Commencez une ligne par # pour en faire un titre.",
            champs: [{ cle: "mentions", label: "Texte", type: "zone", lignes: 14 }],
          },
          {
            titre: "Confidentialité",
            champs: [
              { cle: "confidentialite", label: "Texte", type: "zone", lignes: 16 },
            ],
          },
        ],
      },
      {
        cle: "seo",
        label: "Référencement",
        description: "Ce que montrent Google et les réseaux sociaux.",
        icone: Search,
        groupes: [
          {
            titre: "Page d'accueil dans les résultats",
            champs: [
              { cle: "titre", label: "Titre", large: true, aide: "60 caractères environ." },
              {
                cle: "description",
                label: "Description",
                type: "zone",
                lignes: 3,
                aide: "160 caractères environ.",
              },
              { cle: "motsCles", label: "Mots clés", large: true },
              {
                cle: "image",
                label: "Image de partage",
                type: "image",
                aide: "1200 × 630 pixels. Vide : image générée avec le nom du site.",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    label: "Administration",
    sections: [
      {
        cle: "listes",
        label: "Listes",
        description: "Choix proposés dans les formulaires de l'administration.",
        icone: ListChecks,
        groupes: [
          {
            titre: "Groupes d'anniversaire",
            champs: [
              {
                cle: "groupesAnniversaire",
                label: "Groupes",
                type: "liste",
                titre: "libelle",
                ajouter: "Ajouter un groupe",
                nouveau: { cle: "", libelle: "" },
                champs: [
                  { cle: "libelle", label: "Nom du groupe", requis: true, large: true },
                ],
              },
            ],
          },
        ],
      },
      {
        cle: "email",
        label: "Envoi des emails",
        description: "Serveur utilisé pour les newsletters, rendez-vous et confirmations.",
        icone: Mail,
        groupes: [
          {
            titre: "Serveur d'envoi (SMTP)",
            champs: [
              { cle: "hote", label: "Serveur", placeholder: "smtp.exemple.com" },
              { cle: "port", label: "Port", type: "nombre", min: 1, max: 65535 },
              { cle: "utilisateur", label: "Identifiant" },
              {
                cle: "motDePasse",
                label: "Mot de passe",
                type: "motdepasse",
                aide: "Enregistré chiffré et jamais réaffiché. Laissez vide pour garder l'actuel.",
              },
            ],
          },
          {
            titre: "Expéditeur",
            champs: [
              { cle: "expediteurNom", label: "Nom affiché" },
              { cle: "expediteurEmail", label: "Adresse", type: "email" },
            ],
          },
        ],
      },
      {
        cle: "securite",
        label: "Sécurité et visites",
        description: "Blocage des connexions suspectes et durée de conservation.",
        icone: ShieldCheck,
        groupes: [
          {
            titre: "Connexions échouées",
            champs: [
              {
                cle: "blocageAutomatique",
                label: "Bloquer automatiquement",
                type: "bascule",
                aide: "L'adresse est bloquée après trop d'échecs.",
              },
              { cle: "echecsMax", label: "Échecs autorisés", type: "nombre", min: 3, max: 50 },
              {
                cle: "fenetreMinutes",
                label: "Sur une durée de (minutes)",
                type: "nombre",
                min: 1,
                max: 1440,
              },
              {
                cle: "blocageMinutes",
                label: "Durée du blocage (minutes)",
                type: "nombre",
                min: 1,
                max: 525600,
              },
            ],
          },
          {
            titre: "Visites et journal",
            champs: [
              {
                cle: "suiviVisites",
                label: "Mesurer les visites",
                type: "bascule",
                aide: "Sans cookie et sans conserver l'adresse IP.",
              },
              {
                cle: "conservationVisitesJours",
                label: "Garder les visites (jours)",
                type: "nombre",
                min: 7,
                max: 3650,
              },
              {
                cle: "conservationJournalJours",
                label: "Garder le journal (jours)",
                type: "nombre",
                min: 30,
                max: 3650,
              },
            ],
          },
        ],
      },
    ],
  },
];

type Objet = Record<string, any>;

/** Lit une valeur à partir d'un chemin (`hero.bouton1.texte`). */
export const lire = (objet: Objet, chemin: string): any =>
  chemin.split(".").reduce((o: any, cle) => o?.[cle], objet);

/** Copie l'objet en remplaçant la valeur désignée par le chemin. */
export const ecrire = (objet: Objet, chemin: string, valeur: unknown): Objet => {
  const [cle, ...reste] = chemin.split(".");
  return {
    ...objet,
    [cle]: reste.length
      ? ecrire(objet?.[cle] || {}, reste.join("."), valeur)
      : valeur,
  };
};
