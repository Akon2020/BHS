"use client";

import { useState } from "react";
import Link from "next/link";
import { Ban, History, Settings2, ShieldCheck, Undo2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { leverBannissement } from "@/actions/securite";
import { Pastille } from "@/components/admin/badge-statut";
import { BoutonExport } from "@/components/admin/bouton-export";
import { BoutonIcone } from "@/components/admin/bouton-icone";
import { useConfirmation } from "@/components/admin/confirmation";
import { ListeAdmin } from "@/components/admin/liste-admin";
import { CartesStats, EnTetePage } from "@/components/admin/page-admin";
import { useGestionListe } from "@/hooks/useGestionListe";
import { formatDateHeure } from "@/lib/media";
import { nomPays } from "@/lib/pays";
import type { Bannissement, TentativeConnexion } from "@/types/admin";
import {
  ModaleBannissement,
  type CibleBannissement,
} from "./modale-bannissement";

const TYPES = { ip: "Adresse IP", pays: "Pays", compte: "Compte" };

const enVigueur = (b: Bannissement) =>
  b.actif && (!b.expireLe || new Date(b.expireLe) > new Date());

export default function SecuritePage() {
  const { version, recharger, executer } = useGestionListe();
  const { confirmer, dialogue } = useConfirmation();
  const [cible, setCible] = useState<CibleBannissement | null>(null);
  const [moi, setMoi] = useState<{ ip: string; pays: string | null } | null>(
    null,
  );

  const lever = async (b: Bannissement) => {
    const ok = await confirmer({
      titre: "Rétablir l'accès ?",
      texte: `${b.libelle || b.valeur} pourra de nouveau utiliser le site.`,
      action: "Rétablir l'accès",
    });
    if (ok) {
      executer(() => leverBannissement(b.idBannissement), "Accès rétabli");
    }
  };

  return (
    <div className="space-y-6">
      <EnTetePage
        titre="Sécurité"
        description="Surveillez les connexions et bloquez une adresse, un compte ou un pays."
      >
        <BoutonExport rapport="connexions" />
        <Button asChild variant="outline" className="bg-card">
          <Link href="/admin/settings?section=securite">
            <Settings2 className="mr-2 h-4 w-4" aria-hidden />
            Règles
          </Link>
        </Button>
        <Button onClick={() => setCible({ type: "ip", valeur: "" })}>
          <Ban className="mr-2 h-4 w-4" aria-hidden />
          Bloquer un accès
        </Button>
      </EnTetePage>
      <CartesStats section="securite" version={version} />

      <Tabs defaultValue="connexions" className="space-y-4">
        <TabsList>
          <TabsTrigger value="connexions">Connexions</TabsTrigger>
          <TabsTrigger value="blocages">Accès bloqués</TabsTrigger>
        </TabsList>
        <TabsContent value="connexions">
          <ListeAdmin<TentativeConnexion>
            ressource="connexions"
            version={version}
            parPage={24}
            cleLigne={(c) => c.idTentative}
            placeholder="Email, adresse IP ou code pays…"
            filtres={[
              {
                cle: "resultat",
                tous: "Toutes les tentatives",
                options: [
                  { valeur: "reussie", label: "Réussies" },
                  { valeur: "echec", label: "Échouées" },
                ],
              },
            ]}
            colonnes={[
              {
                titre: "Compte",
                rendu: (c) => (
                  <span className="break-all font-medium">
                    {c.email || "Non précisé"}
                  </span>
                ),
              },
              {
                titre: "Résultat",
                rendu: (c) => (
                  <Pastille ton={c.reussie ? "succes" : "danger"}>
                    {c.reussie
                      ? "Réussie"
                      : c.motif === "compte_banni"
                        ? "Compte bloqué"
                        : "Échec"}
                  </Pastille>
                ),
              },
              {
                titre: "Origine",
                rendu: (c) => (
                  <div>
                    <p>{c.pays ? nomPays(c.pays) : "Pays inconnu"}</p>
                    <p className="text-sm text-muted-foreground">{c.ip}</p>
                  </div>
                ),
              },
              {
                titre: "Appareil",
                rendu: (c) =>
                  [c.navigateur, c.systeme].filter(Boolean).join(", ") ||
                  "Inconnu",
              },
              { titre: "Date", rendu: (c) => formatDateHeure(c.createdAt) },
            ]}
            actions={(c) =>
              c.ip ? (
                <BoutonIcone
                  label={`Bloquer ${c.ip}`}
                  icone={Ban}
                  danger
                  onClick={() => setCible({ type: "ip", valeur: c.ip! })}
                />
              ) : null
            }
            vide={{ icone: History, titre: "Aucune connexion enregistrée" }}
          />
        </TabsContent>
        <TabsContent value="blocages" className="space-y-4">
          {moi && (
            <p className="text-sm text-muted-foreground">
              Vous êtes connecté depuis {moi.ip}
              {moi.pays ? ` (${nomPays(moi.pays)})` : ""}. Cette adresse et ce
              pays ne peuvent pas être bloqués.
            </p>
          )}
          <ListeAdmin<Bannissement>
            ressource="bannissements"
            version={version}
            parPage={24}
            cleLigne={(b) => b.idBannissement}
            onDonnees={(p) => setMoi(p.brut.moi)}
            placeholder="Adresse, nom ou motif…"
            filtres={[
              {
                cle: "etat",
                tous: "En vigueur et terminés",
                defaut: "actif",
                options: [
                  { valeur: "actif", label: "En vigueur" },
                  { valeur: "termine", label: "Terminés" },
                ],
              },
              {
                cle: "type",
                tous: "Tous les types",
                options: Object.entries(TYPES).map(([valeur, label]) => ({
                  valeur,
                  label,
                })),
              },
            ]}
            colonnes={[
              {
                titre: "Cible",
                rendu: (b) => (
                  <div className="min-w-0">
                    <p className="break-all font-medium">
                      {b.libelle || b.valeur}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {TYPES[b.type]}
                    </p>
                  </div>
                ),
              },
              {
                titre: "Motif",
                rendu: (b) => (
                  <div>
                    <p>{b.motif || "Non précisé"}</p>
                    <p className="text-sm text-muted-foreground">
                      {b.automatique
                        ? "Blocage automatique"
                        : b.createur && `Par ${b.createur.nomComplet}`}
                    </p>
                  </div>
                ),
              },
              { titre: "Depuis", rendu: (b) => formatDateHeure(b.createdAt) },
              {
                titre: "Jusqu'au",
                rendu: (b) =>
                  !b.actif ? (
                    <Pastille>Levé</Pastille>
                  ) : b.expireLe ? (
                    formatDateHeure(b.expireLe)
                  ) : (
                    "Sans limite"
                  ),
              },
            ]}
            actions={(b) =>
              enVigueur(b) ? (
                <BoutonIcone
                  label="Rétablir l'accès"
                  icone={Undo2}
                  onClick={() => lever(b)}
                />
              ) : null
            }
            vide={{
              icone: ShieldCheck,
              titre: "Aucun accès bloqué",
              texte:
                "Les adresses qui échouent trop souvent à se connecter sont bloquées automatiquement.",
            }}
          />
        </TabsContent>
      </Tabs>

      <ModaleBannissement
        cible={cible}
        onClose={() => setCible(null)}
        onEnregistre={recharger}
      />
      {dialogue}
    </div>
  );
}
