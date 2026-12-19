"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Eye, PenSquare, Send, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { deleteMessageEnvoye } from "@/actions/message";
import { BadgeStatut } from "@/components/admin/badge-statut";
import { BoutonIcone } from "@/components/admin/bouton-icone";
import { ListeAdmin } from "@/components/admin/liste-admin";
import { EnTetePage } from "@/components/admin/page-admin";
import { useGestionListe } from "@/hooks/useGestionListe";
import { formatDateCourte } from "@/lib/media";
import type { MessageEnvoye } from "@/types/user";

export default function SentMessagesPage() {
  const [ouvert, setOuvert] = useState<MessageEnvoye | null>(null);
  const liste = useGestionListe<MessageEnvoye>({
    titre: "Supprimer ce message ?",
    description: (m) => `« ${m.sujet} » sera retiré des messages envoyés.`,
    supprimer: (m) => deleteMessageEnvoye(m.idMessage),
    succes: "Message supprimé",
  });

  return (
    <div className="space-y-6">
      <EnTetePage
        titre="Messages envoyés"
        description="Messages écrits depuis l'administration."
      >
        <Button variant="outline" asChild className="bg-card">
          <Link href="/admin/contact">
            <ArrowLeft className="mr-2 h-4 w-4" aria-hidden />
            Messages reçus
          </Link>
        </Button>
        <Button asChild>
          <Link href="/admin/contact/new">
            <PenSquare className="mr-2 h-4 w-4" aria-hidden />
            Écrire
          </Link>
        </Button>
      </EnTetePage>
      <ListeAdmin<MessageEnvoye>
        ressource="messagesEnvoyes"
        version={liste.version}
        cleLigne={(m) => m.idMessage}
        placeholder="Destinataire, sujet ou message…"
        filtres={[
          {
            cle: "statut",
            tous: "Tous les envois",
            options: [
              { valeur: "envoye", label: "Envoyés" },
              { valeur: "echec", label: "En échec" },
            ],
          },
        ]}
        colonnes={[
          {
            titre: "Destinataire",
            rendu: (m) => (
              <div className="min-w-0">
                <p className="font-medium">
                  {m.destinataireNom || m.destinataireEmail}
                </p>
                {m.destinataireNom && (
                  <p className="break-all text-sm text-muted-foreground">
                    {m.destinataireEmail}
                  </p>
                )}
              </div>
            ),
          },
          {
            titre: "Sujet",
            className: "w-2/5",
            rendu: (m) => <span className="line-clamp-2">{m.sujet}</span>,
          },
          { titre: "Statut", rendu: (m) => <BadgeStatut statut={m.statut} /> },
          { titre: "Date", rendu: (m) => formatDateCourte(m.createdAt) },
        ]}
        actions={(m) => (
          <>
            <BoutonIcone
              label="Lire"
              icone={Eye}
              onClick={() => setOuvert(m)}
            />
            <BoutonIcone
              label="Supprimer"
              icone={Trash2}
              danger
              onClick={() => liste.demanderSuppression(m)}
            />
          </>
        )}
        vide={{ icone: Send, titre: "Aucun message envoyé" }}
      />
      <Dialog open={!!ouvert} onOpenChange={(o) => !o && setOuvert(null)}>
        <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{ouvert?.sujet}</DialogTitle>
            <DialogDescription>
              À {ouvert?.destinataireNom || ouvert?.destinataireEmail}
            </DialogDescription>
          </DialogHeader>
          <p className="whitespace-pre-line break-words text-sm leading-relaxed">
            {ouvert?.message}
          </p>
        </DialogContent>
      </Dialog>
      {liste.modale}
    </div>
  );
}
