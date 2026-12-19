import { DataTypes } from "sequelize";
import db from "../database/db.js";

// Erreurs de l'API, regroupées par signature (message + route).
const ErreurSysteme = db.define(
  "ErreurSysteme",
  {
    idErreur: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    signature: { type: DataTypes.STRING(64), allowNull: false, unique: true },
    message: { type: DataTypes.STRING(500), allowNull: false },
    methode: { type: DataTypes.STRING(10), allowNull: true },
    route: { type: DataTypes.STRING(255), allowNull: true },
    pile: { type: DataTypes.TEXT, allowNull: true },
    occurrences: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
    },
    derniereFois: { type: DataTypes.DATE, allowNull: false },
    resolue: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
  },
  {
    tableName: "erreurs_systeme",
    timestamps: true,
    indexes: [{ fields: ["derniereFois"] }],
  },
);

export default ErreurSysteme;
