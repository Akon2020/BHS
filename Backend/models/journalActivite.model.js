import { DataTypes } from "sequelize";
import db from "../database/db.js";

// Journal des actions effectuées dans l'administration.
const JournalActivite = db.define(
  "JournalActivite",
  {
    idJournal: {
      type: DataTypes.BIGINT,
      primaryKey: true,
      autoIncrement: true,
    },
    idUtilisateur: { type: DataTypes.INTEGER, allowNull: true },
    nomUtilisateur: { type: DataTypes.STRING(150), allowNull: true },
    role: { type: DataTypes.STRING(20), allowNull: true },
    action: { type: DataTypes.STRING(30), allowNull: false },
    module: { type: DataTypes.STRING(60), allowNull: false },
    cible: { type: DataTypes.STRING(255), allowNull: true },
    methode: { type: DataTypes.STRING(10), allowNull: false },
    route: { type: DataTypes.STRING(255), allowNull: false },
    statutHttp: { type: DataTypes.INTEGER, allowNull: false },
    ip: { type: DataTypes.STRING(45), allowNull: true },
    pays: { type: DataTypes.STRING(2), allowNull: true },
  },
  {
    tableName: "journal_activites",
    timestamps: true,
    updatedAt: false,
    indexes: [{ fields: ["createdAt"] }, { fields: ["idUtilisateur"] }],
  },
);

export default JournalActivite;
