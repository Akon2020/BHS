import { DataTypes } from "sequelize";

/**
 * Met à niveau les tables existantes sans perte de données : ajoute les
 * colonnes manquantes et élargit celles dont la définition a évolué.
 * Rejouable à chaque démarrage.
 */
export const mettreAJourSchema = async (queryInterface) => {
  const tables = new Map();
  const decrire = async (table) => {
    if (!tables.has(table)) {
      tables.set(
        table,
        await queryInterface.describeTable(table).catch(() => null),
      );
    }
    return tables.get(table);
  };

  const ajouter = async (table, colonne, definition) => {
    const desc = await decrire(table);
    if (desc && !desc[colonne]) {
      await queryInterface.addColumn(table, colonne, definition);
    }
  };

  // `doitChanger` compare la description actuelle de la colonne.
  const modifier = async (table, colonne, definition, doitChanger) => {
    const desc = await decrire(table);
    if (desc?.[colonne] && doitChanger(desc[colonne])) {
      await queryInterface.changeColumn(table, colonne, definition);
    }
  };
  const enumSans = (valeur) => (c) => !String(c.type).includes(`'${valeur}'`);

  // Anniversaires : groupe, type et visibilité de l'intention de prière.
  await ajouter("anniversaires", "groupe", {
    type: DataTypes.STRING(60),
    allowNull: false,
    defaultValue: "burning_heart",
  });
  await ajouter("anniversaires", "type", {
    type: DataTypes.ENUM("naissance", "mariage", "ordination", "autre"),
    allowNull: false,
    defaultValue: "naissance",
  });
  await ajouter("anniversaires", "typeAutre", {
    type: DataTypes.STRING(100),
    allowNull: true,
  });
  await ajouter("anniversaires", "afficherPublic", {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
  });
  await ajouter("demandes_priere", "idAnniversaire", {
    type: DataTypes.INTEGER,
    allowNull: true,
  });

  // Calendrier : les entrées déjà saisies étaient visibles par toute l'équipe.
  await ajouter("entreescalendrier", "visibilite", {
    type: DataTypes.ENUM("personnel", "equipe"),
    allowNull: false,
    defaultValue: "equipe",
  });

  // Contenus rattachés à un événement.
  const lienEvenement = { type: DataTypes.INTEGER, allowNull: true };
  await ajouter("galeries", "idEvenement", lienEvenement);
  await ajouter("blogs", "idEvenement", lienEvenement);
  await ajouter("fichiers", "idEvenement", lienEvenement);
  await ajouter("fichiers", "lienEvenement", {
    type: DataTypes.ENUM("recit", "compte_rendu"),
    allowNull: true,
  });

  // Gestionnaire de fichiers : dossiers, favoris, corbeille.
  await ajouter("fichiers", "idDossier", {
    type: DataTypes.INTEGER,
    allowNull: true,
  });
  await ajouter("fichiers", "favori", {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
  });
  await ajouter("fichiers", "supprimeLe", {
    type: DataTypes.DATE,
    allowNull: true,
  });
  const obligatoire = (c) => c.allowNull === false;
  await modifier(
    "fichiers",
    "description",
    { type: DataTypes.TEXT, allowNull: true },
    obligatoire,
  );
  await modifier(
    "fichiers",
    "idCategorie",
    { type: DataTypes.INTEGER, allowNull: true },
    obligatoire,
  );

  // Témoignages déposés par le public.
  await modifier(
    "temoignages",
    "statut",
    {
      type: DataTypes.ENUM("brouillon", "publie", "en_attente", "refuse"),
      allowNull: false,
      defaultValue: "brouillon",
    },
    enumSans("en_attente"),
  );
  await ajouter("temoignages", "email", {
    type: DataTypes.STRING(150),
    allowNull: true,
  });
  await ajouter("temoignages", "source", {
    type: DataTypes.ENUM("admin", "public"),
    allowNull: false,
    defaultValue: "admin",
  });

  // Rendez-vous : suivi après la rencontre et séries de créneaux.
  await modifier(
    "rendezVous",
    "statut",
    {
      type: DataTypes.ENUM(
        "en_attente",
        "approuve",
        "refuse",
        "reprogramme",
        "termine",
        "annule",
      ),
      allowNull: false,
      defaultValue: "en_attente",
    },
    enumSans("termine"),
  );
  await ajouter("creneauxRdv", "lieu", {
    type: DataTypes.STRING(150),
    allowNull: true,
  });
  await ajouter("creneauxRdv", "serie", {
    type: DataTypes.STRING(40),
    allowNull: true,
  });
};
