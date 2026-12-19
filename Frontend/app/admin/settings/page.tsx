"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ExternalLink,
  Loader2,
  RotateCcw,
  Save,
  Send,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/use-toast";
import {
  getParametresAdmin,
  reinitialiserParametres,
  testerEmail,
  updateParametres,
} from "@/actions/parametres";
import { useConfirmation } from "@/components/admin/confirmation";
import { EnTetePage, EtatVide } from "@/components/admin/page-admin";
import { construireParametres } from "@/lib/parametres";
import { cn } from "@/lib/utils";
import { GrilleChamps, champManquant } from "./champs";
import { SECTIONS, type SectionParametres } from "./schema";

type Valeurs = Record<string, any>;

const TOUTES = SECTIONS.flatMap((g) => g.sections);
const PRIVEES = ["email", "securite", "listes"];

interface EditeurProps {
  section: SectionParametres;
  enregistrees: Valeurs;
  onEnregistrees: (valeurs: Valeurs) => void;
  onModifie: (modifie: boolean) => void;
}

function Editeur({
  section,
  enregistrees,
  onEnregistrees,
  onModifie,
}: EditeurProps) {
  const router = useRouter();
  const [valeurs, setValeurs] = useState(enregistrees);
  const [envoi, setEnvoi] = useState(false);
  const [test, setTest] = useState(false);
  const { confirmer, dialogue } = useConfirmation();

  const modifie = useMemo(
    () => JSON.stringify(valeurs) !== JSON.stringify(enregistrees),
    [valeurs, enregistrees],
  );
  useEffect(() => onModifie(modifie), [modifie, onModifie]);

  const appliquer = (recues: Valeurs) => {
    // Une section du site peut n'avoir que des valeurs d'origine.
    const completes = PRIVEES.includes(section.cle)
      ? recues
      : (construireParametres({ [section.cle]: recues }) as Valeurs)[
          section.cle
        ];
    setValeurs(completes);
    onEnregistrees(completes);
    router.refresh();
  };

  const agir = async (action: () => Promise<Valeurs>, succes: string) => {
    try {
      setEnvoi(true);
      appliquer(await action());
      toast({ title: succes });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Action impossible",
        description: error.message,
      });
    } finally {
      setEnvoi(false);
    }
  };

  const enregistrer = (e: React.FormEvent) => {
    e.preventDefault();
    const manque = champManquant(
      section.groupes.flatMap((g) => g.champs),
      valeurs,
    );
    if (manque) {
      toast({
        variant: "destructive",
        title: "Un champ obligatoire est vide",
        description: manque,
      });
      return;
    }
    agir(
      () => updateParametres(section.cle, valeurs),
      PRIVEES.includes(section.cle)
        ? "Paramètres enregistrés"
        : "Enregistré : le site est à jour",
    );
  };

  const reinitialiser = async () => {
    const ok = await confirmer({
      titre: `Rétablir « ${section.label} » ?`,
      texte:
        "Toutes les modifications de cette rubrique seront remplacées par les valeurs d'origine.",
      action: "Rétablir",
    });
    if (ok) {
      agir(
        () => reinitialiserParametres(section.cle),
        "Valeurs d'origine rétablies",
      );
    }
  };

  const envoyerTest = async () => {
    try {
      setTest(true);
      toast({ title: await testerEmail() });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Le test a échoué",
        description: error.message,
      });
    } finally {
      setTest(false);
    }
  };

  return (
    <form onSubmit={enregistrer} className="min-w-0 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">{section.label}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {section.description}
          </p>
        </div>
        {section.page && (
          <Button asChild variant="ghost" size="sm">
            <a href={section.page} target="_blank" rel="noreferrer">
              Voir sur le site
              <ExternalLink className="ml-2 h-4 w-4" aria-hidden />
            </a>
          </Button>
        )}
      </div>

      {section.groupes.map((g) => (
        <fieldset
          key={g.titre}
          className="min-w-0 rounded-2xl border bg-card p-5 sm:p-6"
        >
          <legend className="sr-only">{g.titre}</legend>
          <h3 className="font-semibold" aria-hidden>
            {g.titre}
          </h3>
          {g.description && (
            <p className="mt-1 text-sm text-muted-foreground">
              {g.description}
            </p>
          )}
          <div className="mt-5">
            <GrilleChamps
              champs={g.champs}
              valeurs={valeurs}
              onChange={setValeurs}
            />
          </div>
        </fieldset>
      ))}

      {section.cle === "email" && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-5">
          <p className="text-sm text-muted-foreground">
            {modifie
              ? "Enregistrez d'abord vos réglages pour les tester."
              : "Un email de test sera envoyé à votre adresse."}
          </p>
          <Button
            type="button"
            variant="outline"
            disabled={modifie || test}
            onClick={envoyerTest}
          >
            {test ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
            ) : (
              <Send className="mr-2 h-4 w-4" aria-hidden />
            )}
            Envoyer un test
          </Button>
        </div>
      )}

      <div className="sticky bottom-3 z-20 flex flex-wrap items-center justify-between gap-2 rounded-2xl border bg-card p-3 shadow-sm">
        <Button
          type="button"
          variant="ghost"
          disabled={envoi}
          onClick={reinitialiser}
        >
          <RotateCcw className="mr-2 h-4 w-4" aria-hidden />
          <span className="sm:hidden">Origine</span>
          <span className="hidden sm:inline">Valeurs d&apos;origine</span>
        </Button>
        <div className="flex items-center gap-2">
          {modifie && (
            <Button
              type="button"
              variant="ghost"
              onClick={() => setValeurs(enregistrees)}
            >
              Annuler
            </Button>
          )}
          <Button type="submit" disabled={!modifie || envoi}>
            {envoi ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
            ) : (
              <Save className="mr-2 h-4 w-4" aria-hidden />
            )}
            Enregistrer
          </Button>
        </div>
      </div>
      {dialogue}
    </form>
  );
}

function Parametres() {
  const router = useRouter();
  const params = useSearchParams();
  const section =
    TOUTES.find((s) => s.cle === params.get("section")) || TOUTES[0];
  const [valeurs, setValeurs] = useState<Record<string, Valeurs> | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [modifie, setModifie] = useState(false);
  const { confirmer, dialogue } = useConfirmation();

  const charger = useCallback(async () => {
    setErreur(null);
    try {
      const { parametres, prives } = await getParametresAdmin();
      setValeurs({
        ...(construireParametres(parametres) as Record<string, Valeurs>),
        ...prives,
      });
    } catch (e: any) {
      setErreur(e.message);
    }
  }, []);

  useEffect(() => {
    charger();
  }, [charger]);

  useEffect(() => {
    if (!modifie) return;
    const retenir = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", retenir);
    return () => window.removeEventListener("beforeunload", retenir);
  }, [modifie]);

  const ouvrir = async (cle: string) => {
    if (cle === section.cle) return;
    if (modifie) {
      const ok = await confirmer({
        titre: "Quitter sans enregistrer ?",
        texte: `Vos modifications de « ${section.label} » seront perdues.`,
        action: "Quitter sans enregistrer",
      });
      if (!ok) return;
    }
    router.push(`/admin/settings?section=${cle}`);
  };

  return (
    <div className="space-y-6">
      <EnTetePage
        titre="Paramètres"
        description="Tout ce qui s'affiche sur le site se modifie ici, sans toucher au code."
      />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[14rem_1fr]">
        <div className="lg:hidden">
          <Select value={section.cle} onValueChange={ouvrir}>
            <SelectTrigger className="w-full bg-card" aria-label="Rubrique">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SECTIONS.map((g) => (
                <SelectGroup key={g.label}>
                  <SelectLabel>{g.label}</SelectLabel>
                  {g.sections.map((s) => (
                    <SelectItem key={s.cle} value={s.cle}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              ))}
            </SelectContent>
          </Select>
        </div>
        <nav
          aria-label="Rubriques"
          className="sticky top-24 hidden max-h-[calc(100dvh-7rem)] self-start overflow-y-auto lg:block"
        >
          {SECTIONS.map((g) => (
            <div key={g.label} className="mb-5">
              <p className="px-3 pb-1 text-xs font-medium text-muted-foreground">
                {g.label}
              </p>
              {g.sections.map((s) => (
                <button
                  key={s.cle}
                  type="button"
                  aria-current={s.cle === section.cle ? "page" : undefined}
                  onClick={() => ouvrir(s.cle)}
                  className={cn(
                    "flex min-h-10 w-full items-center gap-3 rounded-xl px-3 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                    s.cle === section.cle
                      ? "bg-primary/10 font-medium text-primary"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  <s.icone className="h-4 w-4 shrink-0" aria-hidden />
                  {s.label}
                </button>
              ))}
            </div>
          ))}
        </nav>

        {erreur ? (
          <EtatVide icone={AlertCircle} titre={erreur}>
            <Button variant="outline" onClick={charger}>
              Réessayer
            </Button>
          </EtatVide>
        ) : !valeurs ? (
          <div className="space-y-4" aria-busy="true">
            <Skeleton className="h-14 w-2/3 rounded-2xl" />
            <Skeleton className="h-56 rounded-2xl" />
            <Skeleton className="h-40 rounded-2xl" />
          </div>
        ) : (
          <Editeur
            key={section.cle}
            section={section}
            enregistrees={valeurs[section.cle] || {}}
            onEnregistrees={(v) =>
              setValeurs((tout) => ({ ...tout, [section.cle]: v }))
            }
            onModifie={setModifie}
          />
        )}
      </div>
      {dialogue}
    </div>
  );
}

export default function ParametresPage() {
  return (
    <Suspense>
      <Parametres />
    </Suspense>
  );
}
