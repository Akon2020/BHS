"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

interface PaginationAdminProps {
  page: number;
  pages: number;
  total: number;
  parPage: number;
  onPage: (page: number) => void;
  onParPage?: (n: number) => void;
  tailles?: number[];
}

/** Numéros affichés : première, dernière et voisines de la page courante. */
const numeros = (page: number, pages: number): (number | "ecart")[] => {
  const utiles = [...new Set([1, page - 1, page, page + 1, pages])]
    .filter((n) => n >= 1 && n <= pages)
    .sort((a, b) => a - b);
  return utiles.flatMap((n, i) =>
    i && n - utiles[i - 1] > 1 ? ["ecart" as const, n] : [n],
  );
};

export function PaginationAdmin({
  page,
  pages,
  total,
  parPage,
  onPage,
  onParPage,
  tailles = [12, 24, 48, 96],
}: PaginationAdminProps) {
  if (!total) return null;
  return (
    <nav
      aria-label="Pagination"
      className="flex flex-col items-center justify-between gap-3 sm:flex-row"
    >
      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        <p className="tabular-nums">
          {(page - 1) * parPage + 1} à {Math.min(page * parPage, total)} sur{" "}
          {total}
        </p>
        {onParPage && total > tailles[0] && (
          <Select
            value={String(parPage)}
            onValueChange={(v) => onParPage(Number(v))}
          >
            <SelectTrigger aria-label="Lignes par page" className="h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {tailles.map((t) => (
                <SelectItem key={t} value={String(t)}>
                  {t} par page
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>
      {pages > 1 && (
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon"
            disabled={page <= 1}
            onClick={() => onPage(page - 1)}
            aria-label="Page précédente"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          {numeros(page, pages).map((n, i) =>
            n === "ecart" ? (
              <span
                key={`e${i}`}
                className="px-1 text-muted-foreground max-sm:hidden"
              >
                …
              </span>
            ) : (
              <Button
                key={n}
                variant={n === page ? "default" : "ghost"}
                size="icon"
                className={cn("tabular-nums", n !== page && "max-sm:hidden")}
                aria-current={n === page ? "page" : undefined}
                aria-label={`Page ${n}`}
                onClick={() => onPage(n)}
              >
                {n}
              </Button>
            ),
          )}
          <Button
            variant="outline"
            size="icon"
            disabled={page >= pages}
            onClick={() => onPage(page + 1)}
            aria-label="Page suivante"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}
    </nav>
  );
}
