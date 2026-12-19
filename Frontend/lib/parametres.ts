import { DEPARTEMENTS_DEFAUT } from "./departements-defaut";

/**
 * Contenus et réglages d'origine du site. L'administration (Paramètres) peut
 * tous les modifier : l'API ne stocke que les différences, fusionnées ici.
 */
export const PARAMETRES_DEFAUT = {
  identite: {
    nom: "Burning Heart",
    slogan: "Pèlerins avec le Christ",
    logo: "",
    presentation:
      "Communauté dédiée à raviver la flamme de l'espérance dans vos cœurs. Rejoignez notre communauté pour grandir spirituellement, trouver du soutien et discerner la volonté de Dieu dans votre vie.",
    droits: "Tous droits réservés.",
  },
  contact: {
    telephone: "+243 898 961 612",
    email: "contact@burningheartihs.org",
    adresse:
      "259 Avenue Patrice Emery Lumumba, Q. Nyalukemba, Bukavu, République Démocratique du Congo",
    horaires: [
      { jour: "Lundi au vendredi", heures: "16h00 à 17h00 (sur rendez-vous)" },
      { jour: "Samedi", heures: "15h00 à 17h00" },
      { jour: "Dimanche", heures: "8h00 à 12h00" },
    ],
    carte:
      "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3986.0225212120026!2d28.87330107577174!3d-2.4994653381572034!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x19c2974c3bce9397%3A0x1519f32559211e7d!2sColl%C3%A8ge%20Alfajiri!5e0!3m2!1sfr!2scd!4v1764982349518!5m2!1sfr!2scd",
  },
  reseaux: {
    facebook: "https://www.facebook.com/burningheart87",
    instagram: "https://www.instagram.com/burningheart87",
    youtube: "https://www.youtube.com/@burningheart-bhis",
    x: "",
    tiktok: "",
    whatsapp: "",
  },
  apparence: {
    couleurClair: "",
    couleurSombre: "",
    arrondi: 12,
    theme: "systeme",
  },
  navigation: {
    liens: [
      { nom: "Accueil", lien: "/", visible: true },
      { nom: "À propos", lien: "/a-propos", visible: true },
      { nom: "Services", lien: "/services", visible: true },
      { nom: "Événements", lien: "/events", visible: true },
      { nom: "Blog", lien: "/blog", visible: true },
      { nom: "Galerie", lien: "/galerie", visible: true },
      { nom: "Prière", lien: "/priere", visible: true },
      { nom: "Fichiers", lien: "/files", visible: true },
      { nom: "Rendez-vous", lien: "/rendez-vous", visible: true },
      { nom: "Contact", lien: "/contact", visible: true },
    ],
    liensPied: [
      { nom: "À propos", lien: "/a-propos", visible: true },
      { nom: "Services", lien: "/services", visible: true },
      { nom: "Événements", lien: "/events", visible: true },
      { nom: "Galerie", lien: "/galerie", visible: true },
      { nom: "Table de prière", lien: "/priere", visible: true },
      { nom: "Témoignages", lien: "/temoignages", visible: true },
      { nom: "Blog", lien: "/blog", visible: true },
      { nom: "Contact", lien: "/contact", visible: true },
    ],
    boutonDon: true,
    texteDon: "Faire un Don",
  },
  accueil: {
    sections: [
      { cle: "alaune", nom: "À la une et agenda", visible: true },
      { cle: "priere", nom: "Table de prière", visible: true },
      { cle: "galerie", nom: "Galerie", visible: true },
      { cle: "apropos", nom: "À propos de nous", visible: true },
      { cle: "temoignages", nom: "Témoignages", visible: true },
      { cle: "newsletter", nom: "Newsletter", visible: true },
      { cle: "contact", nom: "Contact", visible: true },
    ],
    hero: {
      titre: "Ravivez la flamme de votre foi",
      texte:
        "Rejoignez une communauté spirituelle dédiée à grandir dans la foi, trouver du soutien et discerner la volonté de Dieu dans votre vie quotidienne.",
      bouton1: { texte: "Découvrir notre mission", lien: "/a-propos" },
      bouton2: { texte: "Nous rejoindre", lien: "/contact" },
      duree: 6,
      assombrir: 50,
      images: [
        { image: "/images/bg.jpg", texte: "Burning Heart" },
        { image: "/images/photodugroupe.jpg", texte: "Le groupe Burning Heart" },
        { image: "/images/image-1.jpg", texte: "Burning Heart, image 1" },
        { image: "/images/image-2.jpg", texte: "Burning Heart, image 2" },
        { image: "/images/image-3.jpg", texte: "Burning Heart, image 3" },
        { image: "/images/image-4.jpg", texte: "Burning Heart, image 4" },
        { image: "/images/image-5.jpg", texte: "Burning Heart, image 5" },
        { image: "/images/image-6.jpg", texte: "Burning Heart, image 6" },
      ],
    },
    alaune: {
      surtitre: "Quoi de neuf",
      titre: "À la une",
      texte:
        "Les dernières nouvelles de Burning Heart et les prochains rendez-vous de la communauté.",
    },
    priere: {
      surtitre: "Table de prière",
      titre: "Aujourd'hui, nous prions pour…",
      texte:
        "Confiez-nous une intention : notre équipe la portera dans sa prière. Elle reste confidentielle si vous le souhaitez.",
      bouton: "Confier une intention",
    },
    galerie: {
      surtitre: "En images",
      titre: "Galerie",
      texte:
        "Retraites, rencontres, célébrations : revivez nos dernières activités.",
    },
    apropos: {
      titre: "À propos de nous",
      image: "",
      texte:
        "Burning Heart, Pèlerins avec le Christ, est un apostolat spirituel et médiatique à but non lucratif désirant soutenir les préférences apostoliques universelles de la Compagnie de Jésus concernant l'aide à porter aux âmes, à trouver Jésus-Christ et à le suivre.\n\nIl se veut un outil pour la promotion du discernement et des Exercices Spirituels et devra cheminer avec les jeunes, les accompagner dans la création d'un avenir plein d'espoir.",
      missionTitre: "Notre Mission",
      mission:
        "Ouvrir l'accès aux exercices spirituels à tous les hommes assoiffés de Dieu pour qu'ils en jouissent et s'attachent au créateur de toute chose.",
      visionTitre: "Notre Vision",
      vision:
        "Devenir un outil de rayonnement spirituel et une référence pour l'expansion évangélique à travers les Exercices Spirituels.",
      bouton: "En savoir plus",
    },
    temoignages: {
      titre: "Témoignages",
      texte: "Découvrez comment Burning Heart a impacté la vie de nos membres.",
      bouton: "Partager mon témoignage",
    },
    newsletter: {
      titre: "Restez informé",
      texte:
        "Inscrivez-vous à notre newsletter pour recevoir les dernières nouvelles, événements et enseignements directement dans votre boîte mail.",
      mention:
        "Nous respectons votre vie privée. Vous pouvez vous désabonner à tout moment.",
    },
    contact: {
      titre: "Contactez-nous",
      texte:
        "Nous sommes là pour répondre à vos questions et vous accueillir dans notre communauté.",
    },
  },
  apropos: {
    titre: "À propos de Burning Heart",
    introduction:
      "Pèlerins avec le Christ : une communauté dédiée à raviver la flamme de l'espérance dans vos cœurs",
    histoireTitre: "Notre Histoire",
    histoire:
      "Burning Heart est née d'une vision : créer un espace où chaque personne peut grandir spirituellement, trouver du soutien et discerner la volonté de Dieu dans sa vie.\n\nBasée à Bukavu en République Démocratique du Congo, notre communauté rassemble des croyants de tous horizons unis par leur désir de vivre pleinement leur foi et d'approfondir leur relation avec le Christ.\n\nÀ travers nos services, nos événements et nos ressources bibliques, nous accompagnons chacun dans son cheminement spirituel, créant un environnement propice à la croissance personnelle et collective.",
    valeursTitre: "Nos Valeurs",
    valeursTexte: "Les principes qui guident notre communauté",
    valeurs: [
      {
        icone: "heart",
        titre: "Foi",
        texte: "Une confiance profonde en Dieu et en sa parole",
      },
      {
        icone: "users",
        titre: "Communauté",
        texte: "Un esprit de fraternité et d'entraide",
      },
      {
        icone: "book",
        titre: "Enseignement",
        texte: "L'importance de la connaissance biblique",
      },
      {
        icone: "target",
        titre: "Mission",
        texte: "Partager l'amour du Christ avec tous",
      },
    ],
    departementsTitre: "Nos Départements",
    departementsTexte:
      "Découvrez les différentes façons dont nous nous impliquons dans la communauté et la faisons grandir.",
    departements: DEPARTEMENTS_DEFAUT,
    missionTitre: "Notre Mission",
    mission:
      "Raviver la flamme de l'espérance dans les cœurs, accompagner chaque personne dans son cheminement spirituel et créer une communauté fraternelle où la foi s'épanouit et se partage.",
  },
  services: {
    titre: "Nos Services",
    introduction:
      "Découvrez les différentes activités et services que nous proposons pour vous accompagner dans votre cheminement spirituel",
    elements: [
      {
        icone: "heart",
        titre: "Cultes Dominicaux",
        description:
          "Rejoignez-nous chaque dimanche pour des moments de louange, de prière et d'enseignement biblique enrichissant.",
        horaire: "Dimanche 9h00 - 12h00",
      },
      {
        icone: "book",
        titre: "Études Bibliques",
        description:
          "Approfondissez votre connaissance des Écritures à travers des sessions d'étude interactives et enrichissantes.",
        horaire: "Mercredi 18h00 - 20h00",
      },
      {
        icone: "users",
        titre: "Groupes de Prière",
        description:
          "Participez à des moments de prière collective pour fortifier votre foi et celle de la communauté.",
        horaire: "Vendredi 17h00 - 19h00",
      },
      {
        icone: "music",
        titre: "Louange et Adoration",
        description:
          "Exprimez votre amour pour Dieu à travers la musique et le chant dans une atmosphère de célébration.",
        horaire: "Dimanche 16h00 - 18h00",
      },
      {
        icone: "baby",
        titre: "École du Dimanche",
        description:
          "Programme d'enseignement biblique adapté aux enfants pour les aider à grandir dans la foi dès leur plus jeune âge.",
        horaire: "Dimanche 9h00 - 11h00",
      },
      {
        icone: "hand-heart",
        titre: "Conseil Spirituel",
        description:
          "Bénéficiez d'un accompagnement personnalisé pour vos questions spirituelles et vos défis personnels.",
        horaire: "Sur rendez-vous",
      },
    ],
    appelTitre: "Vous souhaitez en savoir plus ?",
    appelTexte:
      "N'hésitez pas à nous contacter pour toute question sur nos services ou pour organiser une visite",
    appelBouton: "Nous contacter",
  },
  pages: {
    evenements: {
      titre: "Nos Événements",
      texte:
        "Découvrez et rejoignez nos moments de prière, de partage et de croissance spirituelle.",
    },
    blog: {
      titre: "Notre Blog",
      texte:
        "Découvrez des articles inspirants, des enseignements profonds et des témoignages qui nourriront votre foi et votre vie spirituelle.",
    },
    galerie: {
      titre: "Galerie",
      texte:
        "Retraites, rencontres, célébrations : quelques images de la vie de la communauté, de la plus récente à la plus ancienne.",
    },
    priere: {
      titre: "Table de prière",
      texte:
        "« Là où deux ou trois sont réunis en mon nom, je suis au milieu d'eux. » Chaque jour, la communauté porte dans la prière les intentions qui lui sont confiées.",
    },
    temoignages: {
      titre: "Témoignages",
      texte:
        "Ce que Dieu fait dans nos vies, raconté par celles et ceux qui marchent avec Burning Heart. Partagez aussi votre expérience.",
    },
    fichiers: {
      titre: "Ressources téléchargeables",
      texte:
        "Accédez aux documents et médias publiés par catégorie, puis consultez en lecture ou téléchargez selon l'accès autorisé.",
    },
    rendezvous: {
      titre: "Prendre rendez-vous",
      texte: "",
    },
    contact: {
      titre: "Contactez-nous",
      texte:
        "Nous sommes là pour répondre à vos questions et vous accompagner dans votre cheminement spirituel",
    },
    identite: {
      titre: "Soumission d'identité",
      texte:
        "Complétez votre fiche d'identité pour finaliser votre dossier. Les champs marqués d'une étoile sont obligatoires.",
    },
    recherche: {
      titre: "Recherche",
      texte: "Trouvez des articles, événements et ressources.",
    },
  },
  don: {
    titre: "Faire un Don",
    texte:
      "Votre générosité nous aide à poursuivre notre mission spirituelle et à accompagner plus de personnes dans leur cheminement avec le Christ.",
    remerciement:
      "Merci pour votre soutien ! Chaque contribution, quelle que soit sa taille, fait une différence dans la vie de notre communauté.",
    mobileMoney: [{ operateur: "Orange Money", numero: "+243 898 961 612" }],
    banque: [
      { libelle: "Bénéficiaire", valeur: "Burning Heart" },
      { libelle: "Banque", valeur: "À compléter" },
      { libelle: "Numéro de compte", valeur: "À compléter" },
    ],
    carte:
      "Le paiement par carte en ligne sera bientôt disponible. En attendant, déclarez votre don ci-dessous : nous vous recontacterons pour le finaliser.",
  },
  seo: {
    titre: "Burning Heart, Pèlerins avec le Christ",
    description:
      "Apostolat spirituel et médiatique ignatien. Ravivez la flamme de votre foi : blog, événements, Exercices Spirituels et accompagnement spirituel.",
    motsCles:
      "Burning Heart, spiritualité ignatienne, Bukavu, Exercices Spirituels, prière",
    image: "",
  },
  legal: {
    mentions:
      "# Éditeur du site\n\nBurning Heart, Pèlerins avec le Christ, apostolat spirituel et médiatique à but non lucratif.\n\n# Contact\n\nL'adresse, le téléphone et l'email de l'éditeur figurent sur la page Contact.\n\n# Propriété des contenus\n\nLes textes et les images publiés sur ce site appartiennent à Burning Heart ou à leurs auteurs. Toute réutilisation demande un accord préalable.",
    confidentialite:
      "# Données que vous nous confiez\n\nLes formulaires du site (contact, rendez-vous, inscription à un événement, don, intention de prière, témoignage, fiche d'identité) enregistrent les informations que vous saisissez. Elles servent uniquement à traiter votre demande.\n\n# Intentions de prière\n\nUne intention n'est affichée sur le site qu'avec votre accord. Votre email n'est jamais publié.\n\n# Mesure de fréquentation\n\nLe site compte les pages vues, le pays et le type d'appareil, sans cookie et sans conserver votre adresse IP.\n\n# Vos droits\n\nVous pouvez demander la consultation, la correction ou la suppression de vos données en nous écrivant depuis la page Contact.",
  },
};

export type ParametresSite = typeof PARAMETRES_DEFAUT;
export type SectionSite = keyof ParametresSite;

type Objet = Record<string, unknown>;
const estObjet = (v: unknown): v is Objet =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** Fusion en profondeur ; une liste enregistrée remplace celle d'origine. */
const fusionner = (base: unknown, modif: unknown): unknown => {
  if (modif === undefined || modif === null) return base;
  if (!estObjet(base)) return modif;
  if (!estObjet(modif)) return base;
  const resultat: Objet = { ...base };
  for (const cle of Object.keys(modif)) {
    resultat[cle] = fusionner(base[cle], modif[cle]);
  }
  return resultat;
};

/**
 * Les blocs de l'accueil ajoutés après un enregistrement restent proposés :
 * ils sont placés à la fin de l'ordre choisi.
 */
const completerSections = (site: ParametresSite): ParametresSite => {
  const connues = PARAMETRES_DEFAUT.accueil.sections;
  const presentes = site.accueil.sections.filter((s) =>
    connues.some((c) => c.cle === s.cle),
  );
  const manquantes = connues.filter(
    (c) => !presentes.some((s) => s.cle === c.cle),
  );
  return {
    ...site,
    accueil: { ...site.accueil, sections: [...presentes, ...manquantes] },
  };
};

export const construireParametres = (
  modifications?: Partial<Record<string, unknown>> | null,
): ParametresSite =>
  completerSections(
    fusionner(PARAMETRES_DEFAUT, modifications || {}) as ParametresSite,
  );

export const LOGO_DEFAUT = "/images/logon.png";
