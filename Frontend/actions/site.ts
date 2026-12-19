"use server";

import { revalidatePath } from "next/cache";

/** Régénère les pages du site après une modification des paramètres. */
export const actualiserSite = async () => {
  revalidatePath("/", "layout");
};
