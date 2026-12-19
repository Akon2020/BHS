"use client";

import Link from "next/link";
import { Eye, Mail, PenSquare, Send } from "lucide-react";

import { Button } from "@/components/ui/button";
import { BadgeStatut, Pastille } from "@/components/admin/badge-statut";
import { BoutonExport } from "@/components/admin/bouton-export";
import { BoutonIcone } from "@/components/admin/bouton-icone";
import { ListeAdmin } from "@/components/admin/liste-admin";
import { CartesStats, EnTetePage } from "@/components/admin/page-admin";
import { formatDateCourte } from "@/lib/media";
import type { Contact } from "@/types/user";

export default function ContactAdminPage() {
  return (
    <div className="space-y-6">
      <EnTetePage
        titre="Messages"
        description="Messages reçus par le formulaire de contact et réponses envoyées."
      >
        <BoutonExport rapport="messages" />
        <Button variant="outline" asChild className="bg-card">
          <Link href="/admin/contact/sent">
            <Send className="mr-2 h-4 w-4" aria-hidden />
            Envoyés
          </Link>
        </Button>
        <Button asChild>
          <Link href="/admin/contact/new">
            <PenSquare className="mr-2 h-4 w-4" aria-hidden />
            Écrire
          </Link>
        </Button>
      </EnTetePage>
      <CartesStats section="messages" />
      <ListeAdmin<Contact>
        ressource="contacts"
        cleLigne={(c) => c.idContact}
        placeholder="Nom, email, sujet ou message…"
        filtres={[
          {
            cle: "statut",
            tous: "Tous les statuts",
            options: [
              { valeur: "nouveau", label: "Nouveaux" },
              { valeur: "lu", label: "Lus" },
              { valeur: "traite", label: "Traités" },
              { valeur: "archive", label: "Archivés" },
            ],
          },
          {
            cle: "repondu",
            tous: "Avec ou sans réponse",
            options: [
              { valeur: "non", label: "Sans réponse" },
              { valeur: "oui", label: "Répondus" },
            ],
          },
        ]}
        colonnes={[
          {
            titre: "Expéditeur",
            rendu: (c) => (
              <div className="min-w-0">
                <p className="font-medium">{c.nomComplet}</p>
                <p className="break-all text-sm text-muted-foreground">
                  {c.email}
                </p>
              </div>
            ),
          },
          {
            titre: "Sujet",
            className: "w-1/3",
            rendu: (c) => <span className="line-clamp-2">{c.sujet}</span>,
          },
          { titre: "Statut", rendu: (c) => <BadgeStatut statut={c.statut} /> },
          {
            titre: "Réponse",
            rendu: (c) => (
              <Pastille ton={c.repondu ? "succes" : "attention"}>
                {c.repondu ? "Répondu" : "À répondre"}
              </Pastille>
            ),
          },
          { titre: "Reçu le", rendu: (c) => formatDateCourte(c.createdAt) },
        ]}
        actions={(c) => (
          <BoutonIcone
            label="Lire et répondre"
            icone={Eye}
            href={`/admin/contact/view/${c.idContact}`}
          />
        )}
        vide={{ icone: Mail, titre: "Aucun message reçu" }}
      />
    </div>
  );
}
