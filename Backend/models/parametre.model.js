import { DataTypes } from "sequelize";
import db from "../database/db.js";

// Réglages du site, une ligne par section. Seules les valeurs modifiées
// dans l'administration sont stockées : le reste vient des valeurs par défaut.
const Parametre = db.define(
  "Parametre",
  {
    section: {
      type: DataTypes.STRING(60),
      primaryKey: true,
    },
    valeurs: {
      type: DataTypes.JSON,
      allowNull: false,
    },
    modifiePar: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
  },
  {
    tableName: "parametres",
    timestamps: true,
  },
);

export default Parametre;
