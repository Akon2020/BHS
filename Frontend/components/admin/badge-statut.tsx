import { cn } from "@/lib/utils";

const TONS = {
  succes: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  attention: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  danger: "bg-red-500/10 text-red-700 dark:text-red-400",
  info: "bg-sky-500/10 text-sky-700 dark:text-sky-400",
  primaire: "bg-primary/10 text-primary",
  neutre: "bg-muted text-muted-foreground",
} as const;

export type Ton = keyof typeof TONS;

// Libellé et couleur de chaque statut utilisé dans l'administration.
const STATUTS: Record<string, [string, Ton]> = {
  publie: ["Publié", "succes"],
  brouillon: ["Brouillon", "neutre"],
  programme: ["Programmé", "attention"],
  archive: ["Archivé", "neutre"],
  annule: ["Annulé", "danger"],
  termine: ["Terminé", "info"],
  envoye: ["Envoyé", "succes"],
  echec: ["Échec", "danger"],
  attente: ["En attente", "attention"],
  en_attente: ["En attente", "attention"],
  approuve: ["Approuvé", "succes"],
  rejete: ["Refusé", "danger"],
  refuse: ["Refusé", "danger"],
  reprogramme: ["Reprogrammé", "info"],
  spam: ["Indésirable", "danger"],
  nouveau: ["Nouveau", "primaire"],
  lu: ["Lu", "info"],
  traite: ["Traité", "succes"],
  actif: ["Actif", "succes"],
  inactif: ["Inactif", "neutre"],
  desabonne: ["Désabonné", "danger"],
  annonce: ["Annoncé", "attention"],
  confirme: ["Confirmé", "succes"],
  nouvelle: ["Nouvelle", "primaire"],
  validee: ["Planifiée", "succes"],
  archivee: ["Archivée", "neutre"],
};

export function Pastille({
  ton = "neutre",
  children,
  className,
}: {
  ton?: Ton;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium",
        TONS[ton],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function BadgeStatut({ statut }: { statut: string }) {
  const [label, ton] = STATUTS[statut] || [statut, "neutre" as const];
  return <Pastille ton={ton}>{label}</Pastille>;
}
