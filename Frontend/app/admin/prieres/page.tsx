"use client";

import { useState } from "react";
import {
  Archive,
  ArchiveRestore,
  Cake,
  CalendarCheck,
  Flame,
  Globe,
  Lock,
  Plus,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  createIntentionEquipe,
  deleteDemandePriere,
  updateDemandePriere,
} from "@/actions/priere";
import { BadgeStatut, Pastille } from "@/components/admin/badge-statut";
import { BoutonExport } from "@/components/admin/bouton-export";
import { BoutonIcone } from "@/components/admin/bouton-icone";
import { ListeAdmin } from "@/components/admin/liste-admin";
import { CartesStats, EnTetePage } from "@/components/admin/page-admin";
import { useGestionListe } from "@/hooks/useGestionListe";
import { aujourdhuiBukavu } from "@/lib/dates";
import { formatDateCourte, formatDateLongue } from "@/lib/media";
import { cn } from "@/lib/utils";
import type { DemandePriere } from "@/types/user";

const auteur = (d: DemandePriere) => {
  if (d.idAnniversaire) return "Anniversaire";
  return d.source === "equipe" ? "Intention de l'équipe" : d.prenom || "Anonyme";
};

export default function PrieresAdminPage() {
  const aujourdhui = aujourdhuiBukavu();
  const [aPlanifier, setAPlanifier] = useState<DemandePriere | null>(null);
  const [planif, setPlanif] = useState({ date: "", texte: "", prenom: "" });
  const [ajout, setAjout] = useState<{ intention: string; date: string } | null>(
    null,
  );
  const [envoi, setEnvoi] = useState(false);
  const liste = useGestionListe<DemandePriere>({
    titre: "Supprimer cette intention ?",
    description: () => "Elle sera définitivement supprimée.",
    supprimer: (d) => deleteDemandePriere(d.idDemandePriere),
    succes: "Intention supprimée",
  });

  const ouvrirPlanif = (d: DemandePriere) => {
    setPlanif({
      date: d.datePriere || aujourdhui,
      texte: d.intentionPublique || "",
      prenom: d.prenom || "",
    });
    setAPlanifier(d);
  };

  const planifier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aPlanifier) return;
    setEnvoi(true);
    const ok = await liste.executer(
      () =>
        updateDemandePriere(aPlanifier.idDemandePriere, {
          statut: "validee",
          datePriere: planif.date,
          intentionPublique: planif.texte.trim() || null,
          prenom: planif.prenom.trim() || null,
        }),
      "Intention planifiée",
    );
    setEnvoi(false);
    if (ok) setAPlanifier(null);
  };

  const ajouter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ajout) return;
    setEnvoi(true);
    const ok = await liste.executer(
      () =>
        createIntentionEquipe({
          intention: ajout.intention.trim(),
          datePriere: ajout.date || undefined,
        }),
      "Intention ajoutée",
    );
    setEnvoi(false);
    if (ok) setAjout(null);
  };

  return (
    <div className="space-y-6">
      <EnTetePage
        titre="Table de prière"
        description="Choisissez le jour où chaque intention sera portée. Les anniversaires s'ajoutent automatiquement."
      >
        <BoutonExport rapport="prieres" />
        <Button onClick={() => setAjout({ intention: "", date: aujourdhui })}>
          <Plus className="mr-2 h-4 w-4" aria-hidden />
          Ajouter une intention
        </Button>
      </EnTetePage>
      <CartesStats section="prieres" version={liste.version} />
      <ListeAdmin<DemandePriere>
        ressource="prieres"
        version={liste.version}
        cleLigne={(d) => d.idDemandePriere}
        placeholder="Prénom, email ou intention…"
        classeGrille="grid grid-cols-1 gap-4 xl:grid-cols-2"
        filtres={[
          {
            cle: "statut",
            tous: "Tous les statuts",
            options: [
              { valeur: "nouvelle", label: "Nouvelles" },
              { valeur: "validee", label: "Planifiées" },
              { valeur: "archivee", label: "Archivées" },
            ],
          },
          {
            cle: "date",
            tous: "Toutes les dates",
            options: [{ valeur: aujourdhui, label: "Aujourd'hui" }],
          },
          {
            cle: "origine",
            tous: "Toutes les origines",
            options: [
              { valeur: "visiteur", label: "Visiteurs" },
              { valeur: "equipe", label: "Équipe" },
              { valeur: "anniversaire", label: "Anniversaires" },
            ],
          },
        ]}
        carte={(d) => {
          const archivee = d.statut === "archivee";
          return (
            <article className="flex h-full flex-col gap-4 rounded-2xl border bg-card p-5">
              <header className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 font-semibold">
                    {d.idAnniversaire && (
                      <Cake className="h-4 w-4 text-primary" aria-hidden />
                    )}
                    {auteur(d)}
                  </p>
                  <p className="break-all text-xs text-muted-foreground">
                    {[d.email, formatDateCourte(d.createdAt)]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <Pastille ton={d.partagePublic ? "info" : "neutre"}>
                    {d.partagePublic ? (
                      <Globe className="h-3 w-3" aria-hidden />
                    ) : (
                      <Lock className="h-3 w-3" aria-hidden />
                    )}
                    {d.partagePublic ? "Publique" : "Confidentielle"}
                  </Pastille>
                  <BadgeStatut statut={d.statut} />
                </div>
              </header>
              <p className="whitespace-pre-line break-words text-sm leading-relaxed">
                {d.intention}
              </p>
              {d.intentionPublique && (
                <div className="rounded-xl bg-muted/60 p-3 text-sm">
                  <p className="text-xs font-medium text-muted-foreground">
                    Texte affiché sur le site
                  </p>
                  <p className="mt-1 break-words">{d.intentionPublique}</p>
                </div>
              )}
              <footer className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                <p
                  className={cn(
                    "flex items-center gap-1.5 text-sm text-muted-foreground",
                    d.datePriere === aujourdhui && "font-medium text-primary",
                  )}
                >
                  <CalendarCheck className="h-4 w-4" aria-hidden />
                  {d.datePriere === aujourdhui
                    ? "Aujourd'hui"
                    : d.datePriere
                      ? formatDateLongue(d.datePriere)
                      : "Pas encore planifiée"}
                </p>
                <div className="flex gap-1">
                  {!archivee && (
                    <Button
                      size="sm"
                      variant={d.datePriere ? "outline" : "default"}
                      onClick={() => ouvrirPlanif(d)}
                    >
                      {d.datePriere ? "Modifier" : "Planifier"}
                    </Button>
                  )}
                  <BoutonIcone
                    label={archivee ? "Restaurer" : "Archiver"}
                    icone={archivee ? ArchiveRestore : Archive}
                    onClick={() =>
                      liste.executer(
                        () =>
                          updateDemandePriere(d.idDemandePriere, {
                            statut: !archivee
                              ? "archivee"
                              : d.datePriere
                                ? "validee"
                                : "nouvelle",
                          }),
                        archivee ? "Intention restaurée" : "Intention archivée",
                      )
                    }
                  />
                  <BoutonIcone
                    label="Supprimer"
                    icone={Trash2}
                    danger
                    onClick={() => liste.demanderSuppression(d)}
                  />
                </div>
              </footer>
            </article>
          );
        }}
        vide={{
          icone: Flame,
          titre: "Aucune intention",
          texte: "Les demandes déposées sur le site arriveront ici.",
        }}
      />

      <Dialog
        open={!!aPlanifier}
        onOpenChange={(o) => !o && setAPlanifier(null)}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Planifier l&apos;intention</DialogTitle>
            <DialogDescription>
              {aPlanifier?.partagePublic
                ? "Elle sera affichée sur la Table de prière le jour choisi."
                : "Intention confidentielle : le site la comptera, sans en afficher le contenu."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={planifier} className="space-y-4">
            <p className="whitespace-pre-line break-words rounded-xl bg-muted/60 p-3 text-sm">
              {aPlanifier?.intention}
            </p>
            <div className="space-y-2">
              <Label htmlFor="pl-date">Jour de prière</Label>
              <Input
                id="pl-date"
                type="date"
                required
                value={planif.date}
                onChange={(e) => setPlanif({ ...planif, date: e.target.value })}
              />
            </div>
            {aPlanifier?.partagePublic && (
              <>
                {aPlanifier.source === "visiteur" && (
                  <div className="space-y-2">
                    <Label htmlFor="pl-prenom">Prénom affiché</Label>
                    <Input
                      id="pl-prenom"
                      placeholder="Anonyme"
                      maxLength={100}
                      value={planif.prenom}
                      onChange={(e) =>
                        setPlanif({ ...planif, prenom: e.target.value })
                      }
                    />
                  </div>
                )}
                <div className="space-y-2">
                  <Label htmlFor="pl-texte">Reformulation (facultatif)</Label>
                  <Textarea
                    id="pl-texte"
                    rows={4}
                    maxLength={2000}
                    placeholder="Laissez vide pour afficher l'intention telle quelle."
                    value={planif.texte}
                    onChange={(e) =>
                      setPlanif({ ...planif, texte: e.target.value })
                    }
                  />
                </div>
              </>
            )}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAPlanifier(null)}
              >
                Annuler
              </Button>
              <Button type="submit" disabled={envoi}>
                Planifier
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!ajout} onOpenChange={(o) => !o && setAjout(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Ajouter une intention</DialogTitle>
            <DialogDescription>
              Ex. « Pour les malades de notre communauté ». Elle sera affichée
              le jour choisi.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={ajouter} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="aj-intention">Intention</Label>
              <Textarea
                id="aj-intention"
                rows={4}
                required
                minLength={5}
                maxLength={2000}
                value={ajout?.intention || ""}
                onChange={(e) =>
                  setAjout((a) => a && { ...a, intention: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="aj-date">Jour de prière</Label>
              <Input
                id="aj-date"
                type="date"
                required
                value={ajout?.date || ""}
                onChange={(e) =>
                  setAjout((a) => a && { ...a, date: e.target.value })
                }
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAjout(null)}
              >
                Annuler
              </Button>
              <Button type="submit" disabled={envoi}>
                Ajouter
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      {liste.modale}
    </div>
  );
}
