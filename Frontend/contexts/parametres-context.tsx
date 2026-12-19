"use client";

import { createContext, useContext } from "react";
import { construireParametres, type ParametresSite } from "@/lib/parametres";

const ParametresContext = createContext<ParametresSite | null>(null);

export function ParametresProvider({
  valeurs,
  children,
}: {
  valeurs: ParametresSite;
  children: React.ReactNode;
}) {
  return (
    <ParametresContext.Provider value={valeurs}>
      {children}
    </ParametresContext.Provider>
  );
}

/** Contenus et réglages du site modifiables dans l'administration. */
export const useParametres = (): ParametresSite =>
  useContext(ParametresContext) ?? construireParametres();
