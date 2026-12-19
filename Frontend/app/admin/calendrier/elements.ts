import type { Ton } from "@/components/admin/badge-statut";
import type { IcsItem } from "@/lib/ics";
import { libelleType } from "@/lib/anniversaires";
import { htmlToText } from "@/lib/html";
import type {
  Anniversaire,
  EntreeCalendrier,
  Evenement,
  RendezVous,
} from "@/types/user";

export type TypeElement = "evenement" | "rdv" | "anniversaire" | "entree";

export interface ElementCalendrier {
  cle: string;
  type: TypeElement;
  /** AAAA-MM-JJ, dans l'année affichée pour un anniversaire. */
  date: string;
  titre: string;
  heureDebut?: string;
  heureFin?: string;
  lieu?: string;
  description?: string;
  /** Description issue de l'éditeur riche (événements uniquement). */
  html?: boolean;
  statut?: string;
  /** Page de l'administration où gérer cet élément. */
  lien?: string;
  entree?: EntreeCalendrier;
  anniversaire?: Anniversaire;
  ics: IcsItem;
}

export const TYPES: Record<
  TypeElement,
  { label: string; point: string; fond: string; ton: Ton }
> = {
  evenement: {
    label: "Événements",
    point: "bg-primary",
    fond: "bg-primary/10 text-primary",
    ton: "primaire",
  },
  rdv: {
    label: "Rendez-vous",
    point: "bg-sky-500",
    fond: "bg-sky-500/10 text-sky-800 dark:text-sky-300",
    ton: "info",
  },
  anniversaire: {
    label: "Anniversaires",
    point: "bg-amber-500",
    fond: "bg-amber-500/15 text-amber-800 dark:text-amber-300",
    ton: "attention",
  },
  entree: {
    label: "Entrées",
    point: "bg-emerald-500",
    fond: "bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
    ton: "succes",
  },
};

const deux = (n: number) => String(n).padStart(2, "0");

interface Sources {
  evenements: Evenement[];
  rdvs: RendezVous[];
  anniversaires: Anniversaire[];
  entrees: EntreeCalendrier[];
}

/** Réunit toutes les sources sur une période (bornes incluses). */
export const construireElements = (
  { evenements, rdvs, anniversaires, entrees }: Sources,
  debut: string,
  fin: string,
): ElementCalendrier[] => {
  const dans = (d?: string | null) => !!d && d >= debut && d <= fin;
  const uid = (cle: string) => `${cle}@burningheart`;
  const liste: ElementCalendrier[] = [];

  for (const e of evenements.filter((x) => dans(x.dateEvenement))) {
    const cle = `evt-${e.idEvenement}`;
    const heures = { heureDebut: e.heureDebut, heureFin: e.heureFin };
    liste.push({
      cle,
      type: "evenement",
      date: e.dateEvenement,
      titre: e.titre,
      ...heures,
      lieu: e.lieu,
      description: e.description,
      html: true,
      statut: e.statut,
      lien: `/admin/events/view/${e.idEvenement}`,
      ics: {
        uid: uid(cle),
        title: e.titre,
        description: htmlToText(e.description),
        location: e.lieu,
        date: e.dateEvenement,
        ...heures,
      },
    });
  }

  const exclus = ["refuse", "annule"];
  for (const r of rdvs.filter((x) => dans(x.date) && !exclus.includes(x.statut))) {
    const cle = `rdv-${r.idRendezVous}`;
    const titre = `Rendez-vous : ${r.nom}`;
    const heures = {
      heureDebut: r.heureDebut,
      heureFin: r.heureFin || undefined,
    };
    liste.push({
      cle,
      type: "rdv",
      date: r.date,
      titre,
      ...heures,
      description: r.motif || undefined,
      statut: r.statut,
      lien: `/admin/agenda?q=${encodeURIComponent(r.nom)}`,
      ics: {
        uid: uid(cle),
        title: titre,
        description: r.motif || undefined,
        date: r.date,
        ...heures,
      },
    });
  }

  // Un anniversaire revient chaque année : on teste celles de la période.
  const annees = [...new Set([debut.slice(0, 4), fin.slice(0, 4)])].map(Number);
  for (const a of anniversaires.filter((x) => x.actif)) {
    for (const annee of annees) {
      const jour = Math.min(a.jour, new Date(annee, a.mois, 0).getDate());
      const date = `${annee}-${deux(a.mois)}-${deux(jour)}`;
      if (!dans(date)) continue;
      const cle = `anniv-${a.idAnniversaire}-${annee}`;
      const titre = `${a.nom} (${libelleType(a).toLowerCase()})`;
      liste.push({
        cle,
        type: "anniversaire",
        date,
        titre,
        description: a.note || undefined,
        anniversaire: a,
        ics: {
          uid: uid(cle),
          title: `Anniversaire : ${titre}`,
          description: a.note || undefined,
          date,
          allDay: true,
          recurringYearly: true,
        },
      });
    }
  }

  for (const en of entrees.filter((x) => dans(x.date))) {
    const cle = `entree-${en.idEntree}`;
    const heures = en.journeeEntiere
      ? {}
      : {
          heureDebut: en.heureDebut || undefined,
          heureFin: en.heureFin || undefined,
        };
    liste.push({
      cle,
      type: "entree",
      date: en.date,
      titre: en.titre,
      ...heures,
      lieu: en.lieu || undefined,
      description: en.description || undefined,
      entree: en,
      ics: {
        uid: uid(cle),
        title: en.titre,
        description: en.description || undefined,
        location: en.lieu || undefined,
        date: en.date,
        ...heures,
        allDay: en.journeeEntiere,
      },
    });
  }

  return liste.sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      (a.heureDebut || "").localeCompare(b.heureDebut || ""),
  );
};
