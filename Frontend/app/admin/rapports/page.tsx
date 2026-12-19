"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  FileSpreadsheet,
  FileText,
  Loader2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/use-toast";
import {
  getApercuRapport,
  getRapports,
  telechargerRapport,
} from "@/actions/admin";
import { EnTetePage, EtatVide } from "@/components/admin/page-admin";
import { aujourdhuiBukavu } from "@/lib/dates";
import type { ApercuRapport, RapportCatalogue } from "@/types/admin";

const LIGNES_APERCU = 20;

/** Périodes proposées, calculées à partir de la date du jour à Bukavu. */
const periodes = () => {
  const jour = aujourdhuiBukavu();
  const [a, m] = jour.split("-").map(Number);
  const deux = (n: number) => String(n).padStart(2, "0");
  const moisPasse = m === 1 ? [a - 1, 12] : [a, m - 1];
  const dernier = new Date(moisPasse[0], moisPasse[1], 0).getDate();
  return [
    { label: "Tout", debut: "", fin: "" },
    { label: "Ce mois", debut: `${a}-${deux(m)}-01`, fin: jour },
    {
      label: "Mois dernier",
      debut: `${moisPasse[0]}-${deux(moisPasse[1])}-01`,
      fin: `${moisPasse[0]}-${deux(moisPasse[1])}-${dernier}`,
    },
    { label: "Cette année", debut: `${a}-01-01`, fin: jour },
    { label: "L'an dernier", debut: `${a - 1}-01-01`, fin: `${a - 1}-12-31` },
  ];
};

function PanneauRapport({
  rapport,
  onClose,
}: {
  rapport: RapportCatalogue | null;
  onClose: () => void;
}) {
  const [periode, setPeriode] = useState({ debut: "", fin: "" });
  const [apercu, setApercu] = useState<ApercuRapport | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [export_, setExport] = useState<"pdf" | "xlsx" | null>(null);
  const cle = rapport?.cle;

  useEffect(() => {
    setPeriode({ debut: "", fin: "" });
    setApercu(null);
    setErreur(null);
  }, [cle]);

  useEffect(() => {
    if (!cle) return;
    let actif = true;
    getApercuRapport(cle, {
      debut: periode.debut || undefined,
      fin: periode.fin || undefined,
    })
      .then((a) => {
        if (!actif) return;
        setApercu(a);
        setErreur(null);
      })
      .catch((e) => actif && setErreur(e.message));
    return () => {
      actif = false;
    };
  }, [cle, periode]);

  const telecharger = async (format: "pdf" | "xlsx") => {
    if (!cle) return;
    try {
      setExport(format);
      await telechargerRapport(cle, format, {
        debut: periode.debut || undefined,
        fin: periode.fin || undefined,
      });
    } catch (e: any) {
      toast({
        variant: "destructive",
        title: "Export impossible",
        description: e.message,
      });
    } finally {
      setExport(null);
    }
  };

  return (
    <Sheet open={!!rapport} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="flex w-full flex-col gap-0 p-0 sm:max-w-3xl">
        <SheetHeader className="space-y-1 px-5 pb-4 pr-12 pt-5 text-left">
          <SheetTitle>{rapport?.titre}</SheetTitle>
          <SheetDescription>{rapport?.description}</SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 pb-5">
          {rapport?.periode && (
            <div className="space-y-3 rounded-2xl border p-4">
              <div className="flex flex-wrap gap-2">
                {periodes().map((p) => {
                  const choisie =
                    p.debut === periode.debut && p.fin === periode.fin;
                  return (
                    <Button
                      key={p.label}
                      size="sm"
                      variant={choisie ? "default" : "outline"}
                      aria-pressed={choisie}
                      onClick={() =>
                        setPeriode({ debut: p.debut, fin: p.fin })
                      }
                    >
                      {p.label}
                    </Button>
                  );
                })}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="rap-debut">Du</Label>
                  <Input
                    id="rap-debut"
                    type="date"
                    max={periode.fin || undefined}
                    value={periode.debut}
                    onChange={(e) =>
                      setPeriode({ ...periode, debut: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="rap-fin">Au</Label>
                  <Input
                    id="rap-fin"
                    type="date"
                    min={periode.debut || undefined}
                    value={periode.fin}
                    onChange={(e) =>
                      setPeriode({ ...periode, fin: e.target.value })
                    }
                  />
                </div>
              </div>
            </div>
          )}

          {erreur ? (
            <EtatVide icone={AlertCircle} titre={erreur} />
          ) : !apercu ? (
            <Skeleton className="h-72 rounded-2xl" />
          ) : !apercu.lignes.length ? (
            <EtatVide
              icone={FileText}
              titre="Rien à exporter"
              texte="Aucune donnée pour cette période."
            />
          ) : (
            <div>
              <p className="mb-2 text-sm text-muted-foreground" role="status">
                {apercu.total.toLocaleString("fr-FR")} ligne
                {apercu.total > 1 ? "s" : ""}
                {apercu.total > LIGNES_APERCU &&
                  `, les ${LIGNES_APERCU} premières sont affichées`}
              </p>
              <div className="overflow-x-auto rounded-2xl border">
                <table className="w-full text-sm">
                  <thead className="bg-muted/60 text-left">
                    <tr>
                      {apercu.colonnes.map((c) => (
                        <th
                          key={c.titre}
                          className="whitespace-nowrap px-3 py-2.5 font-medium"
                        >
                          {c.titre}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {apercu.lignes.slice(0, LIGNES_APERCU).map((l, i) => (
                      <tr key={i}>
                        {l.map((v, j) => (
                          <td
                            key={j}
                            className="max-w-64 truncate px-3 py-2"
                            title={String(v ?? "")}
                          >
                            {v}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 border-t p-5">
          {(
            [
              ["pdf", "Télécharger en PDF", FileText],
              ["xlsx", "Télécharger en Excel", FileSpreadsheet],
            ] as const
          ).map(([format, label, Icone]) => (
            <Button
              key={format}
              variant={format === "pdf" ? "default" : "outline"}
              disabled={!!export_ || !apercu?.lignes.length}
              onClick={() => telecharger(format)}
            >
              {export_ === format ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
              ) : (
                <Icone className="mr-2 h-4 w-4" aria-hidden />
              )}
              <span className="hidden sm:inline">{label}</span>
              <span className="sm:hidden">{format === "pdf" ? "PDF" : "Excel"}</span>
            </Button>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
}

export default function RapportsPage() {
  const [rapports, setRapports] = useState<RapportCatalogue[] | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [choisi, setChoisi] = useState<RapportCatalogue | null>(null);

  const charger = useCallback(() => {
    setErreur(null);
    getRapports()
      .then(setRapports)
      .catch((e) => setErreur(e.message));
  }, []);

  useEffect(charger, [charger]);

  const groupes = [...new Set((rapports || []).map((r) => r.groupe))];

  return (
    <div className="space-y-8">
      <EnTetePage
        titre="Rapports"
        description="Choisissez un rapport, vérifiez son contenu, puis téléchargez-le en PDF ou en Excel."
      />
      {erreur ? (
        <EtatVide icone={AlertCircle} titre={erreur}>
          <Button variant="outline" onClick={charger}>
            Réessayer
          </Button>
        </EtatVide>
      ) : !rapports ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 9 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
      ) : (
        groupes.map((g) => (
          <section key={g}>
            <h2 className="mb-3 text-lg font-semibold">{g}</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {rapports
                .filter((r) => r.groupe === g)
                .map((r) => (
                  <button
                    key={r.cle}
                    type="button"
                    onClick={() => setChoisi(r)}
                    className="group flex items-start justify-between gap-4 rounded-2xl border bg-card p-5 text-left transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span>
                      <span className="block font-medium">{r.titre}</span>
                      <span className="mt-1 block text-sm text-muted-foreground">
                        {r.description}
                      </span>
                    </span>
                    <ArrowRight
                      className="mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary"
                      aria-hidden
                    />
                  </button>
                ))}
            </div>
          </section>
        ))
      )}
      <PanneauRapport rapport={choisi} onClose={() => setChoisi(null)} />
    </div>
  );
}
