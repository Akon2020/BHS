import { DataTypes } from "sequelize";
import db from "../database/db.js";

// Dossier du gestionnaire de fichiers (arborescence par idParent).
const Dossier = db.define(
  "Dossier",
  {
    idDossier: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    nom: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    idParent: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    couleur: {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
    supprimeLe: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: "Date de mise à la corbeille",
    },
    createdBy: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
  },
  {
    tableName: "dossiers",
    timestamps: true,
    indexes: [{ fields: ["idParent"] }],
  },
);

export default Dossier;
