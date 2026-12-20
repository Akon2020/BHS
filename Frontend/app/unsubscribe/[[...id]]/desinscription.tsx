"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, MailX, type LucideIcon } from "lucide-react";

import {
  changerAbonnement,
  demanderLienDesinscription,
  getDesinscription,
  type EtatAbonnement,
} from "@/actions/desinscription";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";

function Bloc({
  icone: Icone,
  titre,
  children,
}: {
  icone: LucideIcon;
  titre: string;
  children: React.ReactNode;
}) {
  return (
    <section className="w-full max-w-lg rounded-2xl border bg-card p-6 text-center sm:p-10">
      <Icone className="mx-auto h-10 w-10 text-primary" aria-hidden />
      <h1 className="mt-5 text-balance font-serif text-3xl font-bold">
        {titre}
      </h1>
      {children}
    </section>
  );
}

const TEXTE = "mt-4 leading-relaxed text-muted-foreground";

/** Lien ancien ou commun à tous : on envoie un lien personnel à l'adresse. */
function DemandeLien({ perime }: { perime: boolean }) {
  const [email, setEmail] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setEnvoi(true);
      setErreur(null);
      setMessage(await demanderLienDesinscription(email));
    } catch (error: any) {
      setErreur(error.message);
    } finally {
      setEnvoi(false);
    }
  };

  if (message) {
    return (
      <Bloc icone={CheckCircle2} titre="Vérifiez votre boîte mail">
        <p className={TEXTE} role="status">
          {message} Ouvrez-le pour terminer votre désinscription.
        </p>
      </Bloc>
    );
  }
  return (
    <Bloc icone={MailX} titre="Se désabonner">
      <p className={TEXTE}>
        {perime && "Ce lien n'est plus valable. "}
        Indiquez l&apos;adresse qui reçoit nos emails : nous vous enverrons un
        lien pour confirmer.
      </p>
      <form onSubmit={envoyer} className="mt-6 space-y-4 text-left">
        <div className="space-y-2">
          <Label htmlFor="desinscription-email">Votre adresse email</Label>
          <Input
            id="desinscription-email"
            type="email"
            autoComplete="email"
            required
            className="h-11"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          {erreur && (
            <p role="alert" className="text-sm text-destructive">
              {erreur}
            </p>
          )}
        </div>
        <Button type="submit" size="lg" className="w-full" disabled={envoi}>
          {envoi && (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
          )}
          Recevoir le lien
        </Button>
      </form>
    </Bloc>
  );
}

export function Desinscription({ id, jeton }: { id: string; jeton: string }) {
  // undefined : chargement ; null : lien non valable.
  const [etat, setEtat] = useState<EtatAbonnement | null | undefined>(
    jeton ? undefined : null,
  );
  const [envoi, setEnvoi] = useState(false);
  const [retabli, setRetabli] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  const charger = useCallback(() => {
    if (!jeton) return;
    setErreur(null);
    getDesinscription(id, jeton)
      .then(setEtat)
      .catch((e) => setErreur(e.message));
  }, [id, jeton]);

  useEffect(charger, [charger]);

  const changer = async (retablir: boolean) => {
    try {
      setEnvoi(true);
      setErreur(null);
      setEtat(await changerAbonnement(id, jeton, retablir));
      setRetabli(retablir);
    } catch (e: any) {
      setErreur(e.message);
    } finally {
      setEnvoi(false);
    }
  };

  const alerte = erreur && (
    <p role="alert" className="mt-4 text-sm text-destructive">
      {erreur}
    </p>
  );
  const attente = envoi && (
    <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
  );

  if (etat === null) return <DemandeLien perime={id !== ""} />;

  if (!etat) {
    return erreur ? (
      <Bloc icone={MailX} titre="Se désabonner">
        {alerte}
        <Button variant="outline" className="mt-6" onClick={charger}>
          Réessayer
        </Button>
      </Bloc>
    ) : (
      <Skeleton
        className="h-80 w-full max-w-lg rounded-2xl"
        aria-label="Chargement"
      />
    );
  }

  if (!etat.abonne) {
    return (
      <Bloc icone={CheckCircle2} titre="Vous êtes désabonné(e)">
        <p className={TEXTE} role="status">
          {etat.email} ne recevra plus nos newsletters ni nos annonces. Vous
          restez le ou la bienvenue sur le site.
        </p>
        {alerte}
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Button asChild size="lg">
            <Link href="/">Retour à l&apos;accueil</Link>
          </Button>
          <Button
            size="lg"
            variant="outline"
            disabled={envoi}
            onClick={() => changer(true)}
          >
            {attente}
            C&apos;était une erreur
          </Button>
        </div>
      </Bloc>
    );
  }

  if (retabli) {
    return (
      <Bloc icone={CheckCircle2} titre="Votre abonnement est rétabli">
        <p className={TEXTE} role="status">
          {etat.email} continuera de recevoir nos nouvelles.
        </p>
        <Button asChild size="lg" className="mt-8">
          <Link href="/">Retour à l&apos;accueil</Link>
        </Button>
      </Bloc>
    );
  }

  return (
    <Bloc icone={MailX} titre="Se désabonner ?">
      <p className={TEXTE}>
        {etat.email} ne recevra plus nos newsletters, ni les annonces
        d&apos;événements et d&apos;anniversaires.
      </p>
      {alerte}
      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <Button size="lg" disabled={envoi} onClick={() => changer(false)}>
          {attente}
          Me désabonner
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/">Rester abonné(e)</Link>
        </Button>
      </div>
    </Bloc>
  );
}
