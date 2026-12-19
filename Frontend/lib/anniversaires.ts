import type { Ton } from "@/components/admin/badge-statut";
import type { Anniversaire, TypeAnniversaire } from "@/types/user";

export const TYPES_ANNIVERSAIRE: Record<
  TypeAnniversaire,
  { label: string; ton: Ton }
> = {
  naissance: { label: "Naissance", ton: "info" },
  mariage: { label: "Mariage", ton: "primaire" },
  ordination: { label: "Ordination", ton: "attention" },
  autre: { label: "Autre", ton: "neutre" },
};

export const libelleType = (a: Anniversaire): string =>
  (a.type === "autre" && a.typeAutre) || TYPES_ANNIVERSAIRE[a.type].label;

export const dansCombien = (jours: number): string => {
  if (jours === 0) return "Aujourd'hui";
  if (jours === 1) return "Demain";
  return `Dans ${jours} jours`;
};
