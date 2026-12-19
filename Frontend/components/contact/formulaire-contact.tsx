"use client";

import { useState } from "react";
import { Loader2, Send } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/use-toast";
import { createContact } from "@/actions/contact";

const vide = { nomComplet: "", email: "", sujet: "", message: "" };

/** Formulaire de contact commun à l'accueil et à la page Contact. */
export function FormulaireContact() {
  const [form, setForm] = useState(vide);
  const [envoi, setEnvoi] = useState(false);

  const champ = (cle: keyof typeof vide) => ({
    id: `contact-${cle}`,
    required: true,
    value: form[cle],
    onChange: (
      e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
    ) => setForm((f) => ({ ...f, [cle]: e.target.value })),
  });

  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setEnvoi(true);
      await createContact(form);
      setForm(vide);
      toast({
        title: "Message envoyé",
        description: "Merci pour votre message. Nous vous répondrons bientôt.",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Erreur",
        description: error.message || "Le message n'a pas pu être envoyé.",
      });
    } finally {
      setEnvoi(false);
    }
  };

  return (
    <form className="space-y-5" onSubmit={envoyer}>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="contact-nomComplet">
            Nom complet <span className="text-destructive">*</span>
          </Label>
          <Input autoComplete="name" {...champ("nomComplet")} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="contact-email">
            Email <span className="text-destructive">*</span>
          </Label>
          <Input type="email" autoComplete="email" {...champ("email")} />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="contact-sujet">
          Sujet <span className="text-destructive">*</span>
        </Label>
        <Input {...champ("sujet")} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="contact-message">
          Message <span className="text-destructive">*</span>
        </Label>
        <Textarea rows={7} {...champ("message")} />
      </div>
      <Button type="submit" size="lg" className="w-full gap-2" disabled={envoi}>
        {envoi ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
        ) : (
          <Send className="h-4 w-4" aria-hidden />
        )}
        {envoi ? "Envoi..." : "Envoyer le message"}
      </Button>
    </form>
  );
}
