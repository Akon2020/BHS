"use client";

import { useState } from "react";
import { CalendarPlus, UserCog } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BoutonExport } from "@/components/admin/bouton-export";
import { CartesStats, EnTetePage } from "@/components/admin/page-admin";
import { useGestionListe } from "@/hooks/useGestionListe";
import { Demandes } from "./demandes";
import { ModaleCoordinateur } from "./modale-coordinateur";
import { ModaleCreneaux } from "./modale-creneaux";
import { SemaineCreneaux } from "./semaine-creneaux";

export default function AgendaAdminPage() {
  const { version, recharger } = useGestionListe();
  const [onglet, setOnglet] = useState("demandes");
  const [coordinateur, setCoordinateur] = useState(false);
  // Date proposée à l'ouverture de nouveaux créneaux.
  const [ajout, setAjout] = useState<{ date?: string } | null>(null);

  return (
    <div className="space-y-6">
      <EnTetePage
        titre="Rendez-vous"
        description="Répondez aux demandes et ouvrez les créneaux que le public peut réserver."
      >
        <BoutonExport rapport="rendezvous" />
        <Button
          variant="outline"
          className="bg-card"
          onClick={() => setCoordinateur(true)}
        >
          <UserCog className="mr-2 h-4 w-4" aria-hidden />
          Coordinateur
        </Button>
        <Button onClick={() => setAjout({})}>
          <CalendarPlus className="mr-2 h-4 w-4" aria-hidden />
          Ouvrir des créneaux
        </Button>
      </EnTetePage>
      <CartesStats section="agenda" version={version} />

      <Tabs value={onglet} onValueChange={setOnglet} className="space-y-4">
        <TabsList>
          <TabsTrigger value="demandes">Demandes</TabsTrigger>
          <TabsTrigger value="creneaux">Créneaux</TabsTrigger>
        </TabsList>
        <TabsContent value="demandes">
          <Demandes version={version} onChange={recharger} />
        </TabsContent>
        <TabsContent value="creneaux">
          <SemaineCreneaux
            version={version}
            onChange={recharger}
            onAjouter={(date) => setAjout({ date })}
          />
        </TabsContent>
      </Tabs>

      <ModaleCreneaux
        ouvert={!!ajout}
        date={ajout?.date}
        onClose={() => setAjout(null)}
        onEnregistre={() => {
          recharger();
          setOnglet("creneaux");
        }}
      />
      <ModaleCoordinateur
        ouvert={coordinateur}
        onClose={() => setCoordinateur(false)}
      />
    </div>
  );
}
