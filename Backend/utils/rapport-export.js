import ExcelJS from "exceljs";
import PDFDocument from "pdfkit";
import fs from "fs";
import { parametres } from "../services/parametres.service.js";
import { FUSEAU } from "./dates.js";
import { cheminLogo } from "./logo.js";

const PRIMAIRE = "#8b1538";
const TEXTE = "#1a1a1a";
const DISCRET = "#6b6b6b";
const BORDURE = "#e5e0e1";
const FOND = "#faf6f7";
const MARGE = 36;

const genereLe = () =>
  new Date().toLocaleString("fr-FR", {
    timeZone: FUSEAU,
    dateStyle: "long",
    timeStyle: "short",
  });

// Les polices standard des PDF ne couvrent que le latin occidental.
const pourPdf = (v) =>
  String(v)
    .replace(/[\u202f\u00a0]/g, " ")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[^ -\u00ff\u0152\u0153\u20ac\u2013\u201c\u201d\u2026]/g, "")
    .replace(/\s+/g, " ")
    .trim();

/** Écrit le rapport en PDF (A4, paysage au-delà de cinq colonnes) dans `flux`. */
export const exporterPdf = (flux, rapport) => {
  const doc = new PDFDocument({
    size: "A4",
    layout: rapport.colonnes.length > 5 ? "landscape" : "portrait",
    margin: MARGE,
    bufferPages: true,
    info: { Title: rapport.titre, Author: parametres("identite").nom },
  });
  doc.pipe(flux);

  const largeur = doc.page.width - 2 * MARGE;
  const bas = doc.page.height - MARGE - 24;
  const poids = rapport.colonnes.reduce((s, c) => s + c.poids, 0);
  const largeurs = rapport.colonnes.map((c) => (c.poids / poids) * largeur);

  const logo = cheminLogo();
  if (fs.existsSync(logo)) doc.image(logo, MARGE, MARGE, { fit: [44, 44] });
  doc.font("Helvetica-Bold").fontSize(18).fillColor(TEXTE);
  doc.text(pourPdf(rapport.titre), MARGE + 56, MARGE + 4, { width: largeur - 56 });
  doc.font("Helvetica").fontSize(9).fillColor(DISCRET);
  doc.text(
    pourPdf(
      [
        parametres("identite").nom,
        rapport.periode && `Période ${rapport.periode}`,
        `${rapport.lignes.length} ligne${rapport.lignes.length > 1 ? "s" : ""}`,
        `Généré le ${genereLe()}`,
      ]
        .filter(Boolean)
        .join("  ·  "),
    ),
    MARGE + 56,
    doc.y + 2,
    { width: largeur - 56 },
  );

  let y = MARGE + 64;

  const hauteurLigne = (cellules) =>
    Math.min(
      Math.max(
        ...cellules.map((c, i) =>
          doc.heightOfString(c || " ", { width: largeurs[i] - 12 }),
        ),
      ),
      58,
    ) + 10;

  const ligne = (cellules, { entete = false, fond = false } = {}) => {
    doc.font(entete ? "Helvetica-Bold" : "Helvetica").fontSize(8.5);
    const h = hauteurLigne(cellules);
    if (entete || fond) {
      doc.rect(MARGE, y, largeur, h).fill(entete ? PRIMAIRE : FOND);
    }
    let x = MARGE;
    cellules.forEach((c, i) => {
      doc.fillColor(entete ? "#ffffff" : TEXTE).text(c, x + 6, y + 5, {
        width: largeurs[i] - 12,
        height: h - 8,
        ellipsis: true,
      });
      x += largeurs[i];
    });
    y += h;
    if (!entete) {
      doc
        .moveTo(MARGE, y)
        .lineTo(MARGE + largeur, y)
        .lineWidth(0.5)
        .strokeColor(BORDURE)
        .stroke();
    }
  };

  const entetes = rapport.colonnes.map((c) => pourPdf(c.titre));
  ligne(entetes, { entete: true });
  if (!rapport.lignes.length) {
    doc.font("Helvetica").fontSize(10).fillColor(DISCRET);
    doc.text("Aucune donnée pour cette sélection.", MARGE, y + 24, {
      width: largeur,
      align: "center",
    });
  }
  rapport.lignes.forEach((l, i) => {
    const cellules = l.map((v) =>
      pourPdf(typeof v === "number" ? v.toLocaleString("fr-FR") : v),
    );
    doc.font("Helvetica").fontSize(8.5);
    if (y + hauteurLigne(cellules) > bas) {
      doc.addPage();
      y = MARGE;
      ligne(entetes, { entete: true });
    }
    ligne(cellules, { fond: i % 2 === 1 });
  });

  const { start, count } = doc.bufferedPageRange();
  for (let p = start; p < start + count; p += 1) {
    doc.switchToPage(p);
    doc.page.margins.bottom = 0;
    doc.font("Helvetica").fontSize(8).fillColor(DISCRET);
    doc.text(
      `Page ${p + 1} sur ${count}`,
      MARGE,
      doc.page.height - MARGE,
      { width: largeur, align: "right", lineBreak: false },
    );
  }
  doc.end();
};

/** Écrit le rapport en classeur Excel dans `flux`. */
export const exporterExcel = async (flux, rapport) => {
  const classeur = new ExcelJS.Workbook();
  classeur.creator = parametres("identite").nom;
  classeur.created = new Date();
  const feuille = classeur.addWorksheet(
    rapport.titre.replace(/[\\/?*[\]:]/g, " ").slice(0, 31),
    { views: [{ state: "frozen", ySplit: 4 }] },
  );

  const derniere = rapport.colonnes.length;
  feuille.addRow([rapport.titre]).font = { bold: true, size: 16 };
  feuille.addRow([
    [rapport.periode && `Période ${rapport.periode}`, `Généré le ${genereLe()}`]
      .filter(Boolean)
      .join(" · "),
  ]).font = { color: { argb: "FF6B6B6B" }, size: 10 };
  feuille.addRow([]);
  feuille.mergeCells(1, 1, 1, derniere);
  feuille.mergeCells(2, 1, 2, derniere);

  const entete = feuille.addRow(rapport.colonnes.map((c) => c.titre));
  entete.height = 22;
  entete.eachCell((c) => {
    c.font = { bold: true, color: { argb: "FFFFFFFF" } };
    c.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: `FF${PRIMAIRE.slice(1).toUpperCase()}` },
    };
    c.alignment = { vertical: "middle" };
  });

  for (const l of rapport.lignes) {
    feuille.addRow(l).alignment = { vertical: "top", wrapText: true };
  }
  rapport.colonnes.forEach((c, i) => {
    const contenu = rapport.lignes.slice(0, 500).map((l) => String(l[i]).length);
    feuille.getColumn(i + 1).width = Math.min(
      Math.max(c.titre.length + 4, ...contenu, 10),
      60,
    );
  });
  feuille.autoFilter = {
    from: { row: 4, column: 1 },
    to: { row: 4, column: derniere },
  };
  await classeur.xlsx.write(flux);
};
