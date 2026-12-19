"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AlertCircle, Mail } from "lucide-react";

import { getSingleNewsletter } from "@/actions/newsletter";
import { EditeurNewsletter } from "@/components/admin/editeur-newsletter";
import { EtatVide } from "@/components/admin/page-admin";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { Newsletter } from "@/types/user";

export default function ModifierNewsletterPage() {
  const { id } = useParams<{ id: string }>();
  const [newsletter, setNewsletter] = useState<Newsletter | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  const charger = useCallback(() => {
    setErreur(null);
    getSingleNewsletter(Number(id))
      .then(setNewsletter)
      .catch((e) => setErreur(e.message));
  }, [id]);

  useEffect(charger, [charger]);

  if (erreur) {
    return (
      <EtatVide icone={AlertCircle} titre={erreur}>
        <Button variant="outline" onClick={charger}>
          Réessayer
        </Button>
      </EtatVide>
    );
  }
  if (!newsletter) {
    return (
      <div className="space-y-6" aria-busy="true">
        <Skeleton className="h-14 w-2/3 rounded-2xl" />
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    );
  }
  if (newsletter.statut === "envoye") {
    return (
      <EtatVide
        icone={Mail}
        titre="Newsletter déjà envoyée"
        texte="Elle ne peut plus être modifiée."
      >
        <Button asChild variant="outline">
          <Link href={`/admin/newsletter/view/${id}`}>Voir la newsletter</Link>
        </Button>
      </EtatVide>
    );
  }
  return <EditeurNewsletter newsletter={newsletter} />;
}
