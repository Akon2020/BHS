"use client";

import { useState } from "react";
import {
  CalendarClock,
  Check,
  CheckCheck,
  Mail,
  MapPin,
  Phone,
  Trash2,
  X,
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
import { deleteRdv, updateStatutRdv } from "@/actions/agenda";
import { BadgeStatut } from "@/components/admin/badge-statut";
import { BoutonIcone } from "@/components/admin/bouton-icone";
import { ListeAdmin } from "@/components/admin/liste-admin";
import { useGestionListe } from "@/hooks/useGestionListe";
import { aujourdhuiBukavu, depuisIso } from "@/lib/dates";
import { formatDateLongue } from "@/lib/media";
import { cn } from "@/lib/utils";
import type { RdvStatut, RendezVous } from "@/types/user";

type Decision = "approuve" | "refuse" | "reprogramme";

const DECISIONS: Record<Decision, { titre: string; bouton: string }> = {
  approuve: { titre: "Approuver le rendez-vous", bouton: "Approuver" },
  refuse: { titre: "Refuser la demande", bouton: "Refuser" },
  reprogramme: { titre: "Proposer une autre date", bouton: "Reprogrammer" },
};

interface DemandesProps {
  version: number;
  onChange: () => void;
}

export function Demandes({ version, onChange }: DemandesProps) {
  const aujourdhui = aujourdhuiBukavu();
  const [decision, setDecision] = useState<{
    rdv: RendezVous;
    statut: Decision;
  } | null>(null);
  const [form, setForm] = useState({
    date: "",
    heureDebut: "",
    heureFin: "",
    note: "",
  });
  const [envoi, setEnvoi] = useState(false);
  const liste = useGestionListe<RendezVous>({
    titre: "Supprimer ce rendez-vous ?",
    description: (r) =>
      `La demande de ${r.nom} sera supprimée sans que la personne soit prévenue. Pour la prévenir, refusez-la.`,
    supprimer: (r) => deleteRdv(r.idRendezVous).then(onChange),
    succes: "Rendez-vous supprimé",
  });

  const decider = (rdv: RendezVous, statut: Decision) => {
    setForm({
      date: rdv.date,
      heureDebut: rdv.heureDebut.slice(0, 5),
      heureFin: rdv.heureFin?.slice(0, 5) || "",
      note: rdv.note || "",
    });
    setDecision({ rdv, statut });
  };

  const changer = (rdv: RendezVous, statut: RdvStatut, message: string) =>
    liste.executer(
      () => updateStatutRdv(rdv.idRendezVous, { statut }).then(onChange),
      message,
    );

  const valider = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!decision) return;
    setEnvoi(true);
    const ok = await liste.executer(
      () =>
        updateStatutRdv(decision.rdv.idRendezVous, {
          statut: decision.statut,
          note: form.note.trim(),
          ...(decision.statut === "reprogramme" && {
            date: form.date,
            heureDebut: form.heureDebut,
            heureFin: form.heureFin || undefined,
          }),
        }).then(onChange),
      `Réponse envoyée à ${decision.rdv.nom}`,
    );
    setEnvoi(false);
    if (ok) setDecision(null);
  };

  return (
    <>
      <ListeAdmin<RendezVous>
        ressource="rendezVous"
        fixes={{ complet: "1" }}
        version={version}
        cleLigne={(r) => r.idRendezVous}
        placeholder="Nom, email, téléphone ou motif…"
        classeGrille="grid grid-cols-1 gap-4 lg:grid-cols-2 2xl:grid-cols-3"
        filtres={[
          {
            cle: "quand",
            tous: "Toutes les dates",
            options: [
              { valeur: "aujourdhui", label: "Aujourd'hui" },
              { valeur: "avenir", label: "À venir" },
              { valeur: "passes", label: "Passés" },
            ],
          },
          {
            cle: "statut",
            tous: "Tous les statuts",
            options: [
              { valeur: "en_attente", label: "En attente" },
              { valeur: "approuve", label: "Approuvés" },
              { valeur: "reprogramme", label: "Reprogrammés" },
              { valeur: "termine", label: "Terminés" },
              { valeur: "refuse", label: "Refusés" },
              { valeur: "annule", label: "Annulés" },
            ],
          },
        ]}
        carte={(r) => {
          const jour = depuisIso(r.date);
          const confirme = ["approuve", "reprogramme"].includes(r.statut);
          const passe = r.date < aujourdhui;
          return (
            <article
              className={cn(
                "flex h-full flex-col gap-4 rounded-2xl border bg-card p-5",
                r.statut === "en_attente" && "border-primary/40",
              )}
            >
              <header className="flex items-start gap-4">
                <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl bg-muted">
                  <span className="font-serif text-2xl font-bold leading-none tabular-nums">
                    {jour.getDate()}
                  </span>
                  <span className="mt-1 text-xs text-muted-foreground">
                    {jour.toLocaleDateString("fr-FR", { month: "short" })}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <p className="break-words font-semibold">{r.nom}</p>
                    <BadgeStatut statut={r.statut} />
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {r.date === aujourdhui
                      ? "Aujourd'hui"
                      : jour.toLocaleDateString("fr-FR", { weekday: "long" })}
                    {", "}
                    <span className="tabular-nums">
                      {[r.heureDebut, r.heureFin]
                        .filter(Boolean)
                        .map((h) => h!.slice(0, 5))
                        .join(" à ")}
                    </span>
                  </p>
                  {r.creneau?.lieu && (
                    <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                      <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden />
                      {r.creneau.lieu}
                    </p>
                  )}
                </div>
              </header>
              {r.motif && (
                <p className="whitespace-pre-line break-words text-sm leading-relaxed">
                  {r.motif}
                </p>
              )}
              {r.note && (
                <div className="rounded-xl bg-muted/60 p-3 text-sm">
                  <p className="text-xs font-medium text-muted-foreground">
                    Votre réponse
                  </p>
                  <p className="mt-1 break-words">{r.note}</p>
                </div>
              )}
              <div className="flex flex-col gap-1 text-sm">
                <a
                  href={`tel:${r.telephone}`}
                  className="flex items-center gap-2 text-muted-foreground hover:text-primary"
                >
                  <Phone className="h-4 w-4 shrink-0" aria-hidden />
                  {r.telephone}
                </a>
                <a
                  href={`mailto:${r.email}`}
                  className="flex items-center gap-2 break-all text-muted-foreground hover:text-primary"
                >
                  <Mail className="h-4 w-4 shrink-0" aria-hidden />
                  {r.email}
                </a>
              </div>
              <footer className="mt-auto flex flex-wrap items-center gap-2 border-t pt-3">
                {r.statut === "en_attente" && (
                  <>
                    <Button size="sm" onClick={() => decider(r, "approuve")}>
                      <Check className="mr-1 h-4 w-4" aria-hidden />
                      Approuver
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => decider(r, "refuse")}
                    >
                      <X className="mr-1 h-4 w-4" aria-hidden />
                      Refuser
                    </Button>
                  </>
                )}
                {confirme && (
                  <>
                    <Button
                      size="sm"
                      variant={passe ? "default" : "outline"}
                      onClick={() =>
                        changer(r, "termine", "Rendez-vous marqué terminé")
                      }
                    >
                      <CheckCheck className="mr-1 h-4 w-4" aria-hidden />
                      Terminé
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        changer(r, "annule", "Rendez-vous annulé")
                      }
                    >
                      Annuler
                    </Button>
                  </>
                )}
                {["refuse", "annule", "termine"].includes(r.statut) && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      changer(r, "en_attente", "Demande remise en attente")
                    }
                  >
                    Rouvrir
                  </Button>
                )}
                <div className="ml-auto flex gap-1">
                  <BoutonIcone
                    label="Proposer une autre date"
                    icone={CalendarClock}
                    onClick={() => decider(r, "reprogramme")}
                  />
                  <BoutonIcone
                    label="Supprimer"
                    icone={Trash2}
                    danger
                    onClick={() => liste.demanderSuppression(r)}
                  />
                </div>
              </footer>
            </article>
          );
        }}
        vide={{
          icone: CalendarClock,
          titre: "Aucune demande de rendez-vous",
          texte: "Ouvrez des créneaux pour que le public puisse réserver.",
        }}
      />

      <Dialog open={!!decision} onOpenChange={(o) => !o && setDecision(null)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {decision && DECISIONS[decision.statut].titre}
            </DialogTitle>
            <DialogDescription>
              {decision &&
                `${decision.rdv.nom}, ${formatDateLongue(decision.rdv.date)} à ${decision.rdv.heureDebut.slice(0, 5)}. Un email lui sera envoyé.`}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={valider} className="space-y-4">
            {decision?.statut === "reprogramme" && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="rp-date">Nouvelle date</Label>
                  <Input
                    id="rp-date"
                    type="date"
                    required
                    min={aujourdhui}
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label htmlFor="rp-debut">Début</Label>
                    <Input
                      id="rp-debut"
                      type="time"
                      required
                      value={form.heureDebut}
                      onChange={(e) =>
                        setForm({ ...form, heureDebut: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="rp-fin">Fin</Label>
                    <Input
                      id="rp-fin"
                      type="time"
                      value={form.heureFin}
                      onChange={(e) =>
                        setForm({ ...form, heureFin: e.target.value })
                      }
                    />
                  </div>
                </div>
              </>
            )}
            <div className="space-y-2">
              <Label htmlFor="rp-note">Message (facultatif)</Label>
              <Textarea
                id="rp-note"
                rows={3}
                placeholder="Il figurera dans l'email de réponse."
                value={form.note}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDecision(null)}
              >
                Retour
              </Button>
              <Button type="submit" disabled={envoi}>
                {envoi
                  ? "Envoi..."
                  : decision && DECISIONS[decision.statut].bouton}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      {liste.modale}
    </>
  );
}
