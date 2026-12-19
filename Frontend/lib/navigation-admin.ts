import {
  Activity,
  Cake,
  Calendar,
  CalendarClock,
  CalendarDays,
  FileBarChart,
  FileText,
  Flame,
  Folder,
  Globe2,
  HandHeart,
  History,
  IdCard,
  Images,
  LayoutDashboard,
  ListTodo,
  Mail,
  MessageSquare,
  MessageSquareText,
  Quote,
  Settings,
  ShieldCheck,
  Tags,
  Timer,
  UserCircle,
  UserPlus,
  Users,
  type LucideIcon,
} from "lucide-react";

export interface LienAdmin {
  label: string;
  href: string;
  icone: LucideIcon;
  /** Autres mots par lesquels on peut chercher cette page. */
  motsCles?: string;
}

/**
 * Source unique du menu de l'administration : barre latérale, titre de la
 * page et recherche rapide. Les droits viennent de `lib/permissions.ts`.
 */
export const NAVIGATION_ADMIN: { label: string; liens: LienAdmin[] }[] = [
  {
    label: "Général",
    liens: [
      { label: "Tableau de bord", href: "/admin", icone: LayoutDashboard, motsCles: "accueil synthèse" },
      { label: "Calendrier", href: "/admin/calendrier", icone: CalendarDays },
    ],
  },
  {
    label: "Contenu",
    liens: [
      { label: "Blog", href: "/admin/blog", icone: FileText, motsCles: "articles publications" },
      { label: "Catégories", href: "/admin/categories", icone: Tags },
      { label: "Commentaires", href: "/admin/comments", icone: MessageSquareText, motsCles: "modération" },
      { label: "Témoignages", href: "/admin/temoignages", icone: Quote },
      { label: "Événements", href: "/admin/events", icone: Calendar, motsCles: "inscriptions retraites" },
      { label: "Table de prière", href: "/admin/prieres", icone: Flame, motsCles: "intentions" },
      { label: "Galerie", href: "/admin/galerie", icone: Images, motsCles: "albums photos" },
      { label: "Fichiers", href: "/admin/files", icone: Folder, motsCles: "disque documents dossiers" },
    ],
  },
  {
    label: "Membres",
    liens: [
      { label: "Utilisateurs", href: "/admin/users", icone: Users, motsCles: "comptes rôles" },
      { label: "Identités", href: "/admin/identities", icone: IdCard, motsCles: "fiches pèlerins" },
      { label: "Équipe", href: "/admin/team", icone: Users, motsCles: "membres internes" },
    ],
  },
  {
    label: "Communication",
    liens: [
      { label: "Messages", href: "/admin/contact", icone: MessageSquare, motsCles: "contact courrier" },
      { label: "Newsletter", href: "/admin/newsletter", icone: Mail },
      { label: "Abonnés", href: "/admin/abonnes", icone: UserPlus },
    ],
  },
  {
    label: "Organisation",
    liens: [
      { label: "Agenda et rendez-vous", href: "/admin/agenda", icone: CalendarClock, motsCles: "créneaux coordinateur" },
      { label: "Tâches", href: "/admin/taches", icone: ListTodo, motsCles: "kanban" },
      { label: "Anniversaires", href: "/admin/anniversaires", icone: Cake, motsCles: "mariage ordination naissance" },
      { label: "Pointage", href: "/admin/pointage", icone: Timer, motsCles: "heures présence" },
    ],
  },
  {
    label: "Finances et rapports",
    liens: [
      { label: "Dons", href: "/admin/dons", icone: HandHeart },
      { label: "Rapports", href: "/admin/rapports", icone: FileBarChart, motsCles: "export pdf excel" },
    ],
  },
  {
    label: "Supervision",
    liens: [
      { label: "Visites du site", href: "/admin/visites", icone: Globe2, motsCles: "pays fréquentation statistiques" },
      { label: "Sécurité", href: "/admin/securite", icone: ShieldCheck, motsCles: "bannissement connexions ip" },
      { label: "Journal d'activité", href: "/admin/journal", icone: History, motsCles: "audit historique" },
      { label: "Santé du système", href: "/admin/systeme", icone: Activity, motsCles: "monitoring erreurs serveur" },
    ],
  },
  {
    label: "Compte",
    liens: [
      { label: "Profil", href: "/admin/profile", icone: UserCircle, motsCles: "mot de passe photo" },
      { label: "Paramètres", href: "/admin/settings", icone: Settings, motsCles: "réglages logo carrousel site" },
    ],
  },
];

const TOUS = NAVIGATION_ADMIN.flatMap((g) => g.liens);

/** Page du menu correspondant à une adresse (sous-pages comprises). */
export const pageAdmin = (pathname: string): LienAdmin | undefined =>
  TOUS.filter(
    (l) =>
      pathname === l.href ||
      (l.href !== "/admin" && pathname.startsWith(`${l.href}/`)),
  ).sort((a, b) => b.href.length - a.href.length)[0];
