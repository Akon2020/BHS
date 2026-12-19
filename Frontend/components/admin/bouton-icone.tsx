import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface BoutonIconeProps {
  label: string;
  icone: LucideIcon;
  href?: string;
  onClick?: () => void;
  danger?: boolean;
  disabled?: boolean;
  className?: string;
}

/** Action d'une ligne, réduite à son icône (avec libellé accessible). */
export function BoutonIcone({
  label,
  icone: Icone,
  href,
  onClick,
  danger,
  disabled,
  className,
}: BoutonIconeProps) {
  const classes = cn(
    danger && "text-destructive hover:bg-destructive/10 hover:text-destructive",
    className,
  );
  if (href) {
    return (
      <Button asChild variant="ghost" size="icon" className={classes}>
        <Link href={href} aria-label={label} title={label}>
          <Icone className="h-4 w-4" />
        </Link>
      </Button>
    );
  }
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={classes}
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
    >
      <Icone className="h-4 w-4" />
    </Button>
  );
}
