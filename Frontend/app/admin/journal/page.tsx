"use client";

import { useState } from "react";
import { History } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Pastille, type Ton } from "@/components/admin/badge-statut";
import { BoutonExport } from "@/components/admin/bouton-export";
import { ListeAdmin } from "@/components/admin/liste-admin";
import { CartesStats, EnTetePage } from "@/components/admin/page-admin";
import { formatDateHeure } from "@/lib/media";
import type { EntreeJournal } from "@/types/admin";

const TONS: [RegExp, Ton][] = [
  [/^création|restauration|levée/, "succes"],
  [/suppression|corbeille|bannissement/, "danger"],
  [/./, "info"],
];

const option = (valeur: string) => ({
  valeur,
  label: valeur.charAt(0).toUpperCase() + valeur.slice(1),
});

const MODULES = [
  "Abonnés",
  "Agenda",
  "Anniversaires",
  "Blog",
  "Calendrier",
  "Catégories",
  "Commentaires",
  "Compte",
  "Dons",
  "Équipe",
  "Événements",
  "Fichiers",
  "Galerie",
  "Identités",
  "Messages",
  "Newsletter",
  "Paramètres",
  "Pointage",
  "Sécurité",
  "Table de prière",
  "Tâches",
  "Témoignages",
  "Utilisateurs",
];

export default function JournalPage() {
  const [debut, setDebut] = useState("");
  const [fin, setFin] = useState("");

  return (
    <div className="space-y-6">
      <EnTetePage
        titre="Journal d'activité"
        description="Qui a fait quoi dans l'administration. Le journal ne peut pas être modifié."
      >
        <BoutonExport rapport="journal" />
      </EnTetePage>
      <CartesStats section="securite" />
      <div className="flex flex-wrap gap-3">
        {(
          [
            ["jr-debut", "Du", debut, setDebut],
            ["jr-fin", "Au", fin, setFin],
          ] as const
        ).map(([id, label, valeur, changer]) => (
          <div key={id} className="flex items-center gap-2">
            <Label htmlFor={id}>{label}</Label>
            <Input
              id={id}
              type="date"
              className="w-40 bg-card"
              value={valeur}
              onChange={(e) => changer(e.target.value)}
            />
          </div>
        ))}
      </div>
      <ListeAdmin<EntreeJournal>
        ressource="journal"
        parPage={20}
        fixes={{ debut: debut || undefined, fin: fin || undefined }}
        cleLigne={(j) => j.idJournal}
        placeholder="Personne ou élément concerné…"
        filtres={[
          {
            cle: "module",
            tous: "Toutes les sections",
            options: MODULES.map(option),
          },
          {
            cle: "action",
            tous: "Toutes les actions",
            options: [
              "création",
              "modification",
              "suppression",
              "mise à la corbeille",
              "restauration",
              "bannissement",
              "levée de bannissement",
            ].map(option),
          },
        ]}
        colonnes={[
          {
            titre: "Personne",
            rendu: (j) => (
              <div>
                <p className="font-medium">{j.nomUtilisateur || "Inconnu"}</p>
                <p className="text-sm text-muted-foreground">{j.role}</p>
              </div>
            ),
          },
          {
            titre: "Action",
            rendu: (j) => (
              <Pastille ton={TONS.find(([m]) => m.test(j.action))![1]}>
                <span className="first-letter:uppercase">{j.action}</span>
              </Pastille>
            ),
          },
          {
            titre: "Élément",
            rendu: (j) => (
              <div className="min-w-0 max-w-md">
                <p>{j.module}</p>
                {j.cible && (
                  <p className="break-words text-sm text-muted-foreground">
                    {j.cible}
                  </p>
                )}
              </div>
            ),
          },
          {
            titre: "Depuis",
            rendu: (j) =>
              [j.ip, j.pays].filter(Boolean).join(", ") || "Inconnu",
          },
          { titre: "Date", rendu: (j) => formatDateHeure(j.createdAt) },
        ]}
        vide={{
          icone: History,
          titre: "Aucune activité",
          texte: "Les prochaines modifications seront consignées ici.",
        }}
      />
    </div>
  );
}
