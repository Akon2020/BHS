"use client";

import { useState } from "react";
import { Download, FileSpreadsheet, FileText, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "@/components/ui/use-toast";
import { telechargerRapport } from "@/actions/admin";

/** Exporte le rapport complet d'une section en PDF ou en Excel. */
export function BoutonExport({ rapport }: { rapport: string }) {
  const [encours, setEncours] = useState(false);

  const exporter = async (format: "pdf" | "xlsx") => {
    try {
      setEncours(true);
      await telechargerRapport(rapport, format);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Export impossible",
        description: error.message,
      });
    } finally {
      setEncours(false);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="gap-2 bg-card" disabled={encours}>
          {encours ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          ) : (
            <Download className="h-4 w-4" aria-hidden />
          )}
          Exporter
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => exporter("pdf")}>
          <FileText className="mr-2 h-4 w-4" aria-hidden />
          Rapport PDF
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => exporter("xlsx")}>
          <FileSpreadsheet className="mr-2 h-4 w-4" aria-hidden />
          Classeur Excel
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
