"use client";

import { useEffect, useState } from "react";
import { BellRing, Cake, EyeOff, Pencil, Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  declencherVerificationAnniversaires,
  deleteAnniversaire,
  getGroupesAnniversaire,
} from "@/actions/anniversaire";
import { Pastille } from "@/components/admin/badge-statut";
import { BoutonExport } from "@/components/admin/bouton-export";
import { BoutonIcone } from "@/components/admin/bouton-icone";
import { useConfirmation } from "@/components/admin/confirmation";
import { FormulaireAnniversaire } from "@/components/admin/formulaire-anniversaire";
import { ListeAdmin } from "@/components/admin/liste-admin";
import { CartesStats, EnTetePage } from "@/components/admin/page-admin";
import { useGestionListe } from "@/hooks/useGestionListe";
import {
  TYPES_ANNIVERSAIRE,
  dansCombien,
  libelleType,
} from "@/lib/anniversaires";
import { MOIS } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { Anniversaire, GroupeAnniversaire } from "@/types/user";

function FicheAnniversaire({
  a,
  groupe,
  onModifier,
  onSupprimer,
}: {
  a: Anniversaire;
  groupe: string;
  onModifier: () => void;
  onSupprimer: () => void;
}) {
  const duJour = a.actif && a.dansJours === 0;
  return (
    <article
      className={cn(
        "flex h-full flex-col rounded-2xl border bg-card p-5",
        duJour && "border-primary ring-1 ring-primary",
        !a.actif && "opacity-60",
      )}
    >
      <div className="flex items-start gap-4">
        <div
          className={cn(
            "flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl",
            duJour
              ? "bg-primary text-primary-foreground"
              : "bg-primary/10 text-primary",
          )}
        >
          <span className="font-serif text-2xl font-bold leading-none tabular-nums">
            {a.jour}
          </span>
          <span className="mt-1 text-xs font-medium">
            {new Date(2024, a.mois - 1, 1).toLocaleDateString("fr-FR", {
              month: "short",
            })}
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="break-words font-semibold leading-snug">{a.nom}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {a.actif ? dansCombien(a.dansJours) : "Fiche inactive"}
            {a.annees ? ` · ${a.annees} ans` : ""}
          </p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-1.5">
        <Pastille ton={TYPES_ANNIVERSAIRE[a.type].ton}>{libelleType(a)}</Pastille>
        <Pastille>{groupe}</Pastille>
        {!a.afficherPublic && (
          <Pastille>
            <EyeOff className="h-3 w-3" aria-hidden />
            Masqué du site
          </Pastille>
        )}
      </div>
      {a.note && (
        <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">
          {a.note}
        </p>
      )}
      <div className="mt-auto flex items-center justify-end gap-1 pt-3">
        <BoutonIcone
          label={`Modifier ${a.nom}`}
          icone={Pencil}
          onClick={onModifier}
        />
        <BoutonIcone
          label={`Supprimer ${a.nom}`}
          icone={Trash2}
          danger
          onClick={onSupprimer}
        />
      </div>
    </article>
  );
}

export default function AnniversairesPage() {
  const [groupes, setGroupes] = useState<GroupeAnniversaire[]>([]);
  const [formOuvert, setFormOuvert] = useState(false);
  const [edition, setEdition] = useState<Anniversaire | null>(null);
  const { confirmer, dialogue } = useConfirmation();
  const liste = useGestionListe<Anniversaire>({
    titre: "Supprimer cet anniversaire ?",
    description: (a) =>
      `La fiche de ${a.nom} et sa prochaine intention de prière seront supprimées.`,
    supprimer: (a) => deleteAnniversaire(a.idAnniversaire),
    succes: "Anniversaire supprimé",
  });

  useEffect(() => {
    getGroupesAnniversaire()
      .then(setGroupes)
      .catch(() => setGroupes([]));
    // Ouverture directe depuis la recherche rapide.
    if (new URLSearchParams(window.location.search).has("ajouter")) {
      setFormOuvert(true);
    }
  }, []);

  const nomGroupe = (cle: string) =>
    groupes.find((g) => g.cle === cle)?.libelle || cle;

  const verifier = async () => {
    const ok = await confirmer({
      titre: "Lancer les alertes maintenant ?",
      texte:
        "Si un anniversaire tombe aujourd'hui, tous les abonnés recevront un email. Cet envoi a normalement lieu chaque matin à 7h.",
      action: "Lancer les alertes",
    });
    if (ok) {
      liste.executer(declencherVerificationAnniversaires, "Alertes vérifiées");
    }
  };

  return (
    <div className="space-y-6">
      <EnTetePage
        titre="Anniversaires"
        description="Naissances, mariages et ordinations à porter dans la prière, du plus proche au plus lointain."
      >
        <BoutonExport rapport="anniversaires" />
        <Button variant="outline" className="bg-card" onClick={verifier}>
          <BellRing className="mr-2 h-4 w-4" aria-hidden />
          Lancer les alertes
        </Button>
        <Button
          onClick={() => {
            setEdition(null);
            setFormOuvert(true);
          }}
        >
          <Plus className="mr-2 h-4 w-4" aria-hidden />
          Ajouter
        </Button>
      </EnTetePage>
      <CartesStats section="anniversaires" version={liste.version} />
      <ListeAdmin<Anniversaire>
        ressource="anniversaires"
        version={liste.version}
        fixes={{ tri: "prochain" }}
        cleLigne={(a) => a.idAnniversaire}
        placeholder="Nom de la personne…"
        classeGrille="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4"
        filtres={[
          {
            cle: "periode",
            tous: "Toute l'année",
            options: [
              { valeur: "aujourdhui", label: "Aujourd'hui" },
              { valeur: "semaine", label: "Cette semaine" },
              { valeur: "semaine_prochaine", label: "Semaine prochaine" },
              { valeur: "mois", label: "Ce mois-ci" },
              { valeur: "30jours", label: "30 prochains jours" },
            ],
          },
          {
            cle: "mois",
            tous: "Tous les mois",
            options: MOIS.map((label, i) => ({
              valeur: String(i + 1),
              label,
            })),
          },
          {
            cle: "groupe",
            tous: "Tous les groupes",
            options: groupes.map((g) => ({
              valeur: g.cle,
              label: g.libelle,
            })),
          },
          {
            cle: "type",
            tous: "Tous les types",
            options: Object.entries(TYPES_ANNIVERSAIRE).map(
              ([valeur, { label }]) => ({ valeur, label }),
            ),
          },
        ]}
        carte={(a) => (
          <FicheAnniversaire
            a={a}
            groupe={nomGroupe(a.groupe)}
            onModifier={() => {
              setEdition(a);
              setFormOuvert(true);
            }}
            onSupprimer={() => liste.demanderSuppression(a)}
          />
        )}
        vide={{
          icone: Cake,
          titre: "Aucun anniversaire",
          texte:
            "Ajoutez une personne : son intention de prière sera planifiée chaque année.",
        }}
      />
      <FormulaireAnniversaire
        ouvert={formOuvert}
        onClose={() => setFormOuvert(false)}
        anniversaire={edition}
        onEnregistre={liste.recharger}
      />
      {liste.modale}
      {dialogue}
    </div>
  );
}
