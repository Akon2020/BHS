import { DataTypes } from "sequelize";
import db from "../database/db.js";

// Accès refusé à une adresse IP, un pays ou un compte.
const Bannissement = db.define(
  "Bannissement",
  {
    idBannissement: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    type: {
      type: DataTypes.ENUM("ip", "pays", "compte"),
      allowNull: false,
    },
    valeur: {
      type: DataTypes.STRING(150),
      allowNull: false,
      comment: "Adresse IP, code pays ISO ou idUtilisateur",
    },
    libelle: { type: DataTypes.STRING(150), allowNull: true },
    motif: { type: DataTypes.STRING(255), allowNull: true },
    automatique: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    expireLe: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: "Vide = sans limite de durée",
    },
    actif: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    createdBy: { type: DataTypes.INTEGER, allowNull: true },
  },
  {
    tableName: "bannissements",
    timestamps: true,
    indexes: [{ fields: ["actif", "type"] }],
  },
);

export default Bannissement;
