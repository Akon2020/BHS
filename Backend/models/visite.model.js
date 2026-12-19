import { DataTypes } from "sequelize";
import db from "../database/db.js";

// Page vue sur le site public. L'adresse IP n'est jamais conservée : seule une
// empreinte, renouvelée chaque jour, permet de compter les visiteurs uniques.
const Visite = db.define(
  "Visite",
  {
    idVisite: {
      type: DataTypes.BIGINT,
      primaryKey: true,
      autoIncrement: true,
    },
    empreinte: { type: DataTypes.STRING(64), allowNull: false },
    chemin: { type: DataTypes.STRING(255), allowNull: false },
    titre: { type: DataTypes.STRING(255), allowNull: true },
    provenance: { type: DataTypes.STRING(255), allowNull: true },
    pays: { type: DataTypes.STRING(2), allowNull: true },
    appareil: { type: DataTypes.STRING(20), allowNull: true },
    navigateur: { type: DataTypes.STRING(40), allowNull: true },
    systeme: { type: DataTypes.STRING(40), allowNull: true },
    langue: { type: DataTypes.STRING(10), allowNull: true },
  },
  {
    tableName: "visites",
    timestamps: true,
    updatedAt: false,
    indexes: [
      { fields: ["createdAt"] },
      { fields: ["empreinte", "createdAt"] },
      { fields: ["chemin"] },
    ],
  },
);

export default Visite;
