"use client";

import { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import QRCode from "qrcode";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "@/components/ui/use-toast";
import { getAllIdentity } from "@/actions/identity";
import { useParametres } from "@/contexts/parametres-context";
import { logoPourPdf } from "@/lib/logo-pdf";
import type { FicheIdentite } from "@/types/user";

type ExportMode = "approved" | "new" | "all";

const getStatusLabel = (identity: FicheIdentite) => {
  if (identity.approuve) return "Approuvée";
  return identity.lu ? "En cours" : "Nouvelle";
};

/** Liste imprimable des fiches d'identité, avec en-tête et QR code. */
export function ExportIdentites({
  ouvert,
  onClose,
}: {
  ouvert: boolean;
  onClose: () => void;
}) {
  const { identite, contact } = useParametres();
  const [isExporting, setIsExporting] = useState(false);

  const handleExportPDF = async (mode: ExportMode) => {
    try {
      setIsExporting(true);
      const { fichesIdentites } = await getAllIdentity();
      const exportList = fichesIdentites.filter((f) =>
        mode === "approved" ? f.approuve : mode === "new" ? !f.lu : true,
      );

      if (exportList.length === 0) {
        toast({
          title: "Aucune donnée",
          description: "Aucune fiche d'identité disponible pour cet export.",
          variant: "destructive",
        });
        return;
      }

      const doc = new jsPDF("p", "mm", "a4");

      const PRIMARY: [number, number, number] = [148, 28, 38];
      const TEXT_DARK: [number, number, number] = [40, 40, 40];
      const MUTED: [number, number, number] = [120, 120, 120];

      const logoBase64 = await logoPourPdf(identite.logo);

      const qrBase64 = await QRCode.toDataURL(
        `${window.location.origin}/admin/identities`,
        {
          margin: 1,
          width: 300,
          color: {
            dark: "#941C26",
            light: "#FFFFFF",
          },
        },
      );

      const exportTitle =
        mode === "approved"
          ? "Liste des identités approuvées"
          : mode === "new"
            ? "Liste des identités nouvelles"
            : "Liste complète des identités";

      doc.addImage(logoBase64, "PNG", 95, 12, 20, 20);
      doc.addImage(qrBase64, "PNG", 175, 12, 18, 18);

      doc.setFontSize(14);
      doc.setTextColor(...TEXT_DARK);
      doc.text(identite.nom.toUpperCase(), 105, 38, { align: "center" });

      doc.setFontSize(10);
      doc.text(identite.slogan.toUpperCase(), 105, 44, { align: "center" });

      doc.setFontSize(9);
      doc.setTextColor(...MUTED);
      doc.text(`Email : ${contact.email}`, 105, 50, {
        align: "center",
      });
      doc.text(`Tél : ${contact.telephone}`, 105, 55, { align: "center" });
      doc.text(`Adresse : ${contact.adresse}`, 105, 60, { align: "center" });

      doc.setTextColor(...TEXT_DARK);
      doc.setFontSize(14);
      doc.text(exportTitle, 14, 75);

      doc.setFontSize(10);
      doc.setTextColor(...MUTED);
      doc.text(`Nombre total : ${exportList.length}`, 14, 82);
      doc.text(`Généré le : ${new Date().toLocaleDateString("fr-FR")}`, 14, 88);

      const rows = exportList.map((identity, i) => [
        i + 1,
        `${identity.nom} ${identity.postnom} ${identity.prenom}`,
        identity.email,
        identity.tel,
        getStatusLabel(identity),
        new Date(identity.dateSoumission).toLocaleDateString("fr-FR"),
      ]);

      autoTable(doc, {
        head: [
          ["#", "Nom complet", "Email", "Téléphone", "Statut", "Soumis le"],
        ],
        body: rows,
        startY: 95,
        theme: "grid",
        headStyles: {
          fillColor: PRIMARY,
          textColor: [255, 255, 255],
          fontStyle: "bold",
        },
        bodyStyles: {
          textColor: TEXT_DARK,
        },
        alternateRowStyles: {
          fillColor: [245, 245, 245],
        },
        styles: {
          fontSize: 9,
          cellPadding: 3,
        },
        margin: { left: 14, right: 14 },
      });

      const pageCount = doc.getNumberOfPages();
      const today = new Date().toLocaleDateString("fr-FR");

      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(9);
        doc.setTextColor(...MUTED);

        doc.text(`Généré par burningheartihs.org • ${today}`, 14, 290);
        doc.text(`Page ${i} / ${pageCount}`, 190, 290, { align: "right" });
      }

      const fileSuffix =
        mode === "approved"
          ? "approuvees"
          : mode === "new"
            ? "nouvelles"
            : "complet";

      doc.save(`BHS-Identites-${fileSuffix}.pdf`);

      onClose();
      toast({
        title: "Export réussi",
        description: "Le fichier PDF a été généré avec succès.",
      });
    } catch (error) {
      console.error(error);
      toast({
        title: "Erreur export PDF",
        description: "Impossible de générer le PDF.",
        variant: "destructive",
      });
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Dialog open={ouvert} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Exporter les fiches d'identité</DialogTitle>
          <DialogDescription>
            Choisissez le type de liste à exporter au format PDF.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-3">
          <Button
            onClick={() => handleExportPDF("approved")}
            disabled={isExporting}
            className="justify-start"
          >
            {isExporting ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Download className="mr-2 h-4 w-4" />
            )}
            Exporter les approuvés
          </Button>

          <Button
            onClick={() => handleExportPDF("new")}
            disabled={isExporting}
            variant="secondary"
            className="justify-start"
          >
            {isExporting ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Download className="mr-2 h-4 w-4" />
            )}
            Exporter les non approuvées (Nouvelles)
          </Button>

          <Button
            onClick={() => handleExportPDF("all")}
            disabled={isExporting}
            variant="outline"
            className="justify-start"
          >
            {isExporting ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Download className="mr-2 h-4 w-4" />
            )}
            Exporter toute la liste
          </Button>
        </div>

        <DialogFooter>
          <Button
            variant="ghost"
            onClick={() => onClose()}
            disabled={isExporting}
          >
            Fermer
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
