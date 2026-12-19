"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, ImagePlus, Loader2, Send, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { deposerTemoignage } from "@/actions/temoignage";

const MAX = 2000;
const MIN = 20;
const PHOTO_MAX = 5 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

const vide = {
  auteur: "",
  fonction: "",
  email: "",
  contenu: "",
  accord: false,
  siteWeb: "",
};

export function FormulaireTemoignage() {
  const [form, setForm] = useState(vide);
  const [photo, setPhoto] = useState<{ fichier: File; url: string } | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [succes, setSucces] = useState<string | null>(null);
  const photoRef = useRef<HTMLInputElement>(null);

  useEffect(
    () => () => {
      if (photo) URL.revokeObjectURL(photo.url);
    },
    [photo],
  );

  const modifier = (cle: keyof typeof vide, valeur: string | boolean) =>
    setForm((f) => ({ ...f, [cle]: valeur }));

  const choisirPhoto = (fichier?: File) => {
    if (!fichier) return;
    if (!TYPES.includes(fichier.type) || fichier.size > PHOTO_MAX) {
      setErreur("La photo doit être une image JPG, PNG ou WEBP de 5 Mo maximum.");
      return;
    }
    setErreur(null);
    setPhoto({ fichier, url: URL.createObjectURL(fichier) });
  };

  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault();
    setErreur(null);
    if (form.auteur.trim().length < 2) return setErreur("Indiquez votre nom.");
    if (form.contenu.trim().length < MIN) {
      return setErreur(`Votre témoignage doit contenir au moins ${MIN} caractères.`);
    }
    if (!form.accord) {
      return setErreur("Cochez la case d'accord pour envoyer votre témoignage.");
    }
    try {
      setEnvoi(true);
      const fd = new FormData();
      Object.entries(form).forEach(([cle, v]) => fd.append(cle, String(v)));
      if (photo) fd.append("photo", photo.fichier);
      setSucces(await deposerTemoignage(fd));
      setForm(vide);
      setPhoto(null);
    } catch (error: any) {
      setErreur(error.message);
    } finally {
      setEnvoi(false);
    }
  };

  if (succes) {
    return (
      <div
        role="status"
        className="flex flex-col items-center rounded-2xl border bg-card px-6 py-12 text-center shadow-sm"
      >
        <CheckCircle2 className="h-12 w-12 text-primary" aria-hidden />
        <p className="mt-4 max-w-sm">{succes}</p>
        <Button
          variant="outline"
          className="mt-6"
          onClick={() => setSucces(null)}
        >
          Écrire un autre témoignage
        </Button>
      </div>
    );
  }

  return (
    <form
      onSubmit={envoyer}
      noValidate
      className="space-y-5 rounded-2xl border bg-card p-6 shadow-sm"
    >
      <div className="space-y-2">
        <Label htmlFor="t-auteur">
          Votre nom <span className="text-destructive">*</span>
        </Label>
        <Input
          id="t-auteur"
          autoComplete="name"
          maxLength={150}
          value={form.auteur}
          onChange={(e) => modifier("auteur", e.target.value)}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="t-fonction">Votre lien avec le groupe</Label>
        <Input
          id="t-fonction"
          maxLength={150}
          placeholder="Ex. Membre depuis 2018"
          value={form.fonction}
          onChange={(e) => modifier("fonction", e.target.value)}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="t-email">Email</Label>
        <Input
          id="t-email"
          type="email"
          autoComplete="email"
          maxLength={150}
          aria-describedby="t-email-aide"
          value={form.email}
          onChange={(e) => modifier("email", e.target.value)}
        />
        <p id="t-email-aide" className="text-xs text-muted-foreground">
          Facultatif. Jamais affiché, il permet à l&apos;équipe de vous écrire.
        </p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="t-contenu">
          Votre témoignage <span className="text-destructive">*</span>
        </Label>
        <Textarea
          id="t-contenu"
          rows={7}
          maxLength={MAX}
          aria-describedby="t-compteur"
          value={form.contenu}
          onChange={(e) => modifier("contenu", e.target.value)}
        />
        <p
          id="t-compteur"
          className="text-right text-xs tabular-nums text-muted-foreground"
        >
          {form.contenu.length} / {MAX}
        </p>
      </div>

      <div className="flex items-center gap-3">
        {photo && (
          <div className="relative">
            {/* Aperçu local : next/image n'est pas adapté aux blobs. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photo.url}
              alt="Votre photo"
              className="h-14 w-14 rounded-full object-cover"
            />
            <button
              type="button"
              aria-label="Retirer la photo"
              onClick={() => setPhoto(null)}
              className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full border bg-background shadow-sm"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
        <Button
          type="button"
          variant="outline"
          className="gap-2"
          onClick={() => photoRef.current?.click()}
        >
          <ImagePlus className="h-4 w-4" aria-hidden />
          {photo ? "Changer la photo" : "Ajouter ma photo"}
        </Button>
        <input
          ref={photoRef}
          type="file"
          accept={TYPES.join(",")}
          className="sr-only"
          tabIndex={-1}
          aria-label="Choisir une photo"
          onChange={(e) => {
            choisirPhoto(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>

      {/* Champ piège anti-robot, invisible pour les visiteurs. */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="t-site">Site web</label>
        <input
          id="t-site"
          tabIndex={-1}
          autoComplete="off"
          value={form.siteWeb}
          onChange={(e) => modifier("siteWeb", e.target.value)}
        />
      </div>

      <div className="flex items-start gap-3 rounded-xl bg-muted/50 p-4">
        <Checkbox
          id="t-accord"
          className="mt-0.5"
          checked={form.accord}
          onCheckedChange={(v) => modifier("accord", v === true)}
        />
        <Label htmlFor="t-accord" className="leading-snug">
          J&apos;accepte que mon nom, ma photo et mon témoignage soient publiés
          sur ce site.
        </Label>
      </div>

      {erreur && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {erreur}
        </p>
      )}
      <Button type="submit" size="lg" className="w-full gap-2" disabled={envoi}>
        {envoi ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
        ) : (
          <Send className="h-4 w-4" aria-hidden />
        )}
        {envoi ? "Envoi en cours..." : "Envoyer mon témoignage"}
      </Button>
    </form>
  );
}
