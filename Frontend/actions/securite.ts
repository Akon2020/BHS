import api from "@/lib/axios";
import type { TypeBannissement } from "@/types/admin";

export const bannir = async (donnees: {
  type: TypeBannissement;
  valeur: string;
  motif?: string;
  /** 0 ou absent : sans limite de durée. */
  dureeMinutes?: number;
}) => {
  try {
    await api.post("/api/securite/bannissements", donnees);
  } catch (error: any) {
    throw new Error(
      error.response?.data?.message || "Le blocage n'a pas pu être enregistré",
    );
  }
};

export const leverBannissement = async (id: number) => {
  try {
    await api.delete(`/api/securite/bannissements/${id}`);
  } catch (error: any) {
    throw new Error(
      error.response?.data?.message || "L'accès n'a pas pu être rétabli",
    );
  }
};
