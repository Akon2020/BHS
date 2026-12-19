import { Button } from "@/components/ui/button";

interface ChoixPeriodeProps {
  label: string;
  valeur: number;
  options: [number, string][];
  onChoisir: (valeur: number) => void;
}

/** Boutons accolés pour choisir une durée d'observation. */
export function ChoixPeriode({
  label,
  valeur,
  options,
  onChoisir,
}: ChoixPeriodeProps) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex w-fit max-w-full overflow-x-auto rounded-lg border bg-card p-0.5"
    >
      {options.map(([v, texte]) => (
        <Button
          key={v}
          size="sm"
          variant={v === valeur ? "secondary" : "ghost"}
          aria-pressed={v === valeur}
          onClick={() => onChoisir(v)}
        >
          {texte}
        </Button>
      ))}
    </div>
  );
}
