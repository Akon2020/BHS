import { DataTypes } from "sequelize";
import db from "../database/db.js";

// Connexions à l'administration, réussies ou non.
const TentativeConnexion = db.define(
  "TentativeConnexion",
  {
    idTentative: {
      type: DataTypes.BIGINT,
      primaryKey: true,
      autoIncrement: true,
    },
    email: { type: DataTypes.STRING(150), allowNull: true },
    idUtilisateur: { type: DataTypes.INTEGER, allowNull: true },
    reussie: { type: DataTypes.BOOLEAN, allowNull: false },
    motif: { type: DataTypes.STRING(60), allowNull: true },
    ip: { type: DataTypes.STRING(45), allowNull: true },
    pays: { type: DataTypes.STRING(2), allowNull: true },
    appareil: { type: DataTypes.STRING(20), allowNull: true },
    navigateur: { type: DataTypes.STRING(40), allowNull: true },
    systeme: { type: DataTypes.STRING(40), allowNull: true },
  },
  {
    tableName: "tentatives_connexion",
    timestamps: true,
    updatedAt: false,
    indexes: [{ fields: ["createdAt"] }, { fields: ["ip", "createdAt"] }],
  },
);

export default TentativeConnexion;
