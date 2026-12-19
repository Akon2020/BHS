"use client";

import { useId, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ImageIcon,
  Loader2,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/use-toast";
import { envoyerImageSite } from "@/actions/parametres";
import { ICONES } from "@/lib/icones";
import { mediaUrl } from "@/lib/media";
import { cn } from "@/lib/utils";
import { ecrire, lire, type Champ } from "./schema";

interface ValeurProps {
  champ: Champ;
  id: string;
  valeur: any;
  onChange: (valeur: any) => void;
}

function ChampImage({ id, valeur, onChange }: Omit<ValeurProps, "champ">) {
  const [envoi, setEnvoi] = useState(false);
  const fichier = useRef<HTMLInputElement>(null);
  const src = mediaUrl(valeur);

  const envoyer = async (image?: File) => {
    if (!image) return;
    try {
      setEnvoi(true);
      onChange(await envoyerImageSite(image));
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Image refusée",
        description: error.message,
      });
    } finally {
      setEnvoi(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-4">
      <div className="flex h-24 w-36 shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-muted/60">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" className="h-full w-full object-contain" />
        ) : (
          <ImageIcon className="h-7 w-7 text-muted-foreground/50" aria-hidden />
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          id={id}
          type="button"
          variant="outline"
          disabled={envoi}
          onClick={() => fichier.current?.click()}
        >
          {envoi ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
          ) : (
            <Upload className="mr-2 h-4 w-4" aria-hidden />
          )}
          {src ? "Remplacer" : "Choisir une image"}
        </Button>
        {valeur && (
          <Button type="button" variant="ghost" onClick={() => onChange("")}>
            Retirer
          </Button>
        )}
      </div>
      <input
        ref={fichier}
        type="file"
        hidden
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => {
          envoyer(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </div>
  );
}

function Saisie({ champ, id, valeur, onChange }: ValeurProps) {
  switch (champ.type) {
    case "zone":
      return (
        <Textarea
          id={id}
          rows={champ.lignes || 3}
          required={champ.requis}
          placeholder={champ.placeholder}
          value={valeur ?? ""}
          onChange={(e) => onChange(e.target.value)}
        />
      );
    case "nombre":
      return (
        <Input
          id={id}
          type="number"
          required
          min={champ.min}
          max={champ.max}
          value={valeur ?? ""}
          onChange={(e) =>
            onChange(e.target.value === "" ? "" : Number(e.target.value))
          }
        />
      );
    case "choix":
      return (
        <Select value={valeur} onValueChange={onChange}>
          <SelectTrigger id={id} className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {champ.options?.map((o) => (
              <SelectItem key={o.valeur} value={o.valeur}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );
    case "icone":
      return (
        <Select value={valeur} onValueChange={onChange}>
          <SelectTrigger id={id} className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(ICONES).map(([cle, { nom, icone: Icone }]) => (
              <SelectItem key={cle} value={cle}>
                <span className="flex items-center gap-2">
                  <Icone className="h-4 w-4" aria-hidden />
                  {nom}
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );
    case "couleur":
      return (
        <div className="flex items-center gap-2">
          <input
            type="color"
            aria-label={`Choisir : ${champ.label}`}
            className={cn(
              "h-10 w-14 cursor-pointer rounded-lg border bg-card p-1",
              !valeur && "opacity-40",
            )}
            // Un sélecteur natif exige une valeur hexadécimale.
            value={/^#[0-9a-f]{6}$/i.test(valeur) ? valeur : "#8f1d3f"}
            onChange={(e) => onChange(e.target.value)}
          />
          <Input
            id={id}
            placeholder="Couleur d'origine"
            pattern="#[0-9a-fA-F]{6}"
            title="Six chiffres ou lettres après le signe #"
            value={valeur ?? ""}
            onChange={(e) => onChange(e.target.value)}
          />
          {valeur && (
            <Button type="button" variant="ghost" onClick={() => onChange("")}>
              Retirer
            </Button>
          )}
        </div>
      );
    case "image":
      return <ChampImage id={id} valeur={valeur} onChange={onChange} />;
    case "motdepasse":
      return (
        <Input
          id={id}
          type="password"
          autoComplete="new-password"
          placeholder="Inchangé"
          value={valeur ?? ""}
          onChange={(e) => onChange(e.target.value)}
        />
      );
    default:
      return (
        <Input
          id={id}
          type={champ.type === "email" || champ.type === "url" ? champ.type : "text"}
          required={champ.requis}
          placeholder={champ.placeholder}
          value={valeur ?? ""}
          onChange={(e) => onChange(e.target.value)}
        />
      );
  }
}

function Liste({ champ, id, valeur, onChange }: ValeurProps) {
  const elements: Record<string, any>[] = Array.isArray(valeur) ? valeur : [];
  const [ouvert, setOuvert] = useState<number | null>(null);
  const champs = champ.champs || [];
  // Une liste réduite à une bascule se règle sans ouvrir l'élément.
  const bascule =
    champs.length === 1 && champs[0].type === "bascule" ? champs[0] : null;

  const deplacer = (de: number, vers: number) => {
    const copie = [...elements];
    const [e] = copie.splice(de, 1);
    copie.splice(vers, 0, e);
    onChange(copie);
    if (ouvert === de) setOuvert(vers);
    else if (ouvert === vers) setOuvert(de);
  };

  return (
    <div className="space-y-2">
      {!elements.length && (
        <p className="rounded-xl border border-dashed p-4 text-center text-sm text-muted-foreground">
          La liste est vide.
        </p>
      )}
      <ol className="space-y-2">
        {elements.map((element, i) => {
          const nom =
            String(lire(element, champ.titre || "") || "") || `Élément ${i + 1}`;
          const image = champs.find((c) => c.type === "image");
          const src = image && mediaUrl(lire(element, image.cle));
          const masque = element.visible === false;
          const deplie = ouvert === i;
          return (
            <li key={i} className="rounded-xl border bg-card">
              <div className="flex items-center gap-1 p-1.5">
                {bascule ? (
                  <span
                    className={cn(
                      "flex min-h-10 min-w-0 flex-1 items-center px-2 text-sm font-medium",
                      masque && "text-muted-foreground",
                    )}
                  >
                    {nom}
                  </span>
                ) : (
                  <button
                    type="button"
                    aria-expanded={deplie}
                    onClick={() => setOuvert(deplie ? null : i)}
                    className="flex min-h-10 min-w-0 flex-1 items-center gap-3 rounded-lg px-2 text-left text-sm font-medium hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 shrink-0 text-muted-foreground transition-transform",
                        !deplie && "-rotate-90",
                      )}
                      aria-hidden
                    />
                    {src && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={src}
                        alt=""
                        className="h-9 w-14 shrink-0 rounded-md object-cover"
                      />
                    )}
                    <span
                      className={cn("truncate", masque && "text-muted-foreground")}
                    >
                      {nom}
                      {masque && " (masqué)"}
                    </span>
                  </button>
                )}
                {bascule && (
                  <Switch
                    className="mr-2"
                    aria-label={`${bascule.label} : ${nom}`}
                    checked={!!lire(element, bascule.cle)}
                    onCheckedChange={(v) =>
                      onChange(
                        elements.map((x, j) =>
                          j === i ? ecrire(x, bascule.cle, v) : x,
                        ),
                      )
                    }
                  />
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={!i}
                  aria-label={`Monter ${nom}`}
                  onClick={() => deplacer(i, i - 1)}
                >
                  <ArrowUp className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={i === elements.length - 1}
                  aria-label={`Descendre ${nom}`}
                  onClick={() => deplacer(i, i + 1)}
                >
                  <ArrowDown className="h-4 w-4" />
                </Button>
                {champ.nouveau && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="text-destructive hover:text-destructive"
                    aria-label={`Retirer ${nom}`}
                    onClick={() => {
                      onChange(elements.filter((_, j) => j !== i));
                      setOuvert(null);
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
              {!bascule && deplie && (
                <div className="border-t p-4">
                  <GrilleChamps
                    champs={champs}
                    valeurs={element}
                    onChange={(v) =>
                      onChange(elements.map((x, j) => (j === i ? v : x)))
                    }
                  />
                </div>
              )}
            </li>
          );
        })}
      </ol>
      {champ.nouveau && (
        <Button
          id={id}
          type="button"
          variant="outline"
          onClick={() => {
            onChange([...elements, structuredClone(champ.nouveau)]);
            setOuvert(elements.length);
          }}
        >
          <Plus className="mr-2 h-4 w-4" aria-hidden />
          {champ.ajouter || "Ajouter"}
        </Button>
      )}
    </div>
  );
}

const LARGES = ["zone", "liste", "image"];

interface GrilleChampsProps {
  champs: Champ[];
  valeurs: Record<string, any>;
  onChange: (valeurs: Record<string, any>) => void;
}

/** Champs d'un groupe, disposés sur une ou deux colonnes. */
export function GrilleChamps({ champs, valeurs, onChange }: GrilleChampsProps) {
  const prefixe = useId();

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
      {champs.map((champ) => {
        const id = `${prefixe}-${champ.cle}`;
        const valeur = lire(valeurs, champ.cle);
        const changer = (v: any) => onChange(ecrire(valeurs, champ.cle, v));
        const large = champ.large || LARGES.includes(champ.type || "");

        if (champ.type === "bascule") {
          return (
            <div
              key={champ.cle}
              className="flex items-center justify-between gap-4 rounded-xl border px-4 py-3 sm:col-span-2"
            >
              <div>
                <Label htmlFor={id}>{champ.label}</Label>
                {champ.aide && (
                  <p className="mt-1 text-sm text-muted-foreground">
                    {champ.aide}
                  </p>
                )}
              </div>
              <Switch id={id} checked={!!valeur} onCheckedChange={changer} />
            </div>
          );
        }

        return (
          <div
            key={champ.cle}
            className={cn("min-w-0 space-y-2", large && "sm:col-span-2")}
          >
            {champ.type === "liste" ? (
              <>
                <p className="text-sm font-medium">{champ.label}</p>
                <Liste
                  champ={champ}
                  id={id}
                  valeur={valeur}
                  onChange={changer}
                />
              </>
            ) : (
              <>
                <Label htmlFor={id}>
                  {champ.label}
                  {champ.requis && (
                    <span className="ml-1 text-destructive">*</span>
                  )}
                </Label>
                <Saisie
                  champ={champ}
                  id={id}
                  valeur={valeur}
                  onChange={changer}
                />
              </>
            )}
            {champ.aide && (
              <p className="text-xs text-muted-foreground">{champ.aide}</p>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** Premier champ obligatoire resté vide, listes repliées comprises. */
export const champManquant = (
  champs: Champ[],
  valeurs: Record<string, any>,
): string | null => {
  for (const champ of champs) {
    const valeur = lire(valeurs, champ.cle);
    if (champ.type === "liste") {
      for (const element of valeur || []) {
        const manque = champManquant(champ.champs || [], element);
        if (manque) return `${champ.label} : ${manque}`;
      }
    } else if (champ.requis && !String(valeur ?? "").trim()) {
      return champ.label;
    }
  }
  return null;
};
