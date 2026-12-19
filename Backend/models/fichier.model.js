import { DataTypes } from "sequelize";
import db from "../database/db.js";

const Fichier = db.define(
  "Fichier",
  {
    idFichier: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    nomReference: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    slug: {
      type: DataTypes.STRING(180),
      allowNull: false,
      unique: true,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    idCategorie: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: "categories",
        key: "idCategorie",
      },
    },
    statut: {
      type: DataTypes.ENUM("brouillon", "publie", "programme", "archive"),
      allowNull: false,
      defaultValue: "brouillon",
    },
    modeAcces: {
      type: DataTypes.ENUM("lecture", "telechargement"),
      allowNull: false,
      defaultValue: "telechargement",
    },
    datePublication: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    fichiers: {
      type: DataTypes.JSON,
      allowNull: false,
      defaultValue: [],
    },
    nombreFichiers: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    tailleTotale: {
      type: DataTypes.BIGINT,
      allowNull: false,
      defaultValue: 0,
    },
    // Emplacement dans le gestionnaire de fichiers (vide = racine).
    idDossier: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    favori: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    supprimeLe: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: "Date de mise à la corbeille",
    },
    // Événement associé (facultatif) et rôle du document.
    idEvenement: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    lienEvenement: {
      type: DataTypes.ENUM("recit", "compte_rendu"),
      allowNull: true,
    },
    createdBy: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: "utilisateurs",
        key: "idUtilisateur",
      },
    },
  },
  {
    tableName: "fichiers",
    timestamps: true,
  },
);

export default Fichier;
