"use client";

import type React from "react";
import { useState, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import {
  createNewsletter,
  sendNewsletter,
  updateNewsletter,
} from "@/actions/newsletter";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/components/ui/use-toast";

import { ArrowLeft, Save, Send, Calendar, Loader2 } from "lucide-react";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";

import { format } from "date-fns";
import { fr } from "date-fns/locale";

import BlogEditor from "@/components/admin/blog-editor";
import type { Newsletter } from "@/types/user";

const HEURE_DEFAUT = "07:00";

/** Création d'une newsletter, ou modification si elle est fournie. */
export function EditeurNewsletter({ newsletter }: { newsletter?: Newsletter }) {
  const router = useRouter();

  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const prevue = newsletter?.dateProgrammee
    ? new Date(newsletter.dateProgrammee)
    : undefined;
  const [jour, setJour] = useState<Date | undefined>(prevue);
  const [heure, setHeure] = useState(
    prevue ? format(prevue, "HH:mm") : HEURE_DEFAUT,
  );

  // Jour et heure réunis, dans le fuseau de la personne qui programme.
  const date = useMemo(() => {
    if (!jour || !heure) return undefined;
    const [h, m] = heure.split(":").map(Number);
    const d = new Date(jour);
    d.setHours(h, m, 0, 0);
    return d;
  }, [jour, heure]);

  const [newsletterData, setNewsletterData] = useState({
    title: newsletter?.titreInterne || "",
    subject: newsletter?.objetMail || "",
    content: newsletter?.contenu || "",
  });

  // =========================
  // Handlers (SAFE / STABLE)
  // =========================

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const { name, value } = e.target;
      setNewsletterData((prev) => ({ ...prev, [name]: value }));
    },
    [],
  );

  const handleEditorChange = useCallback((content: string) => {
    setNewsletterData((prev) => ({ ...prev, content }));
  }, []);

  const validateForm = useCallback(() => {
    const errors: string[] = [];

    if (!newsletterData.title.trim()) {
      errors.push("Le titre interne est obligatoire");
    }
    if (!newsletterData.subject.trim()) {
      errors.push("L’objet de l’email est obligatoire");
    }
    if (!newsletterData.content.trim()) {
      errors.push("Le contenu est obligatoire");
    }

    return errors;
  }, [newsletterData]);

  const handleSubmit = useCallback(
    async (action: "draft" | "send" | "schedule") => {
      const errors = validateForm();

      if (errors.length > 0) {
        toast({
          title: "Erreur de validation",
          description: errors.join(". "),
          variant: "destructive",
        });
        return;
      }

      if (action === "schedule" && date && date <= new Date()) {
        toast({
          title: "Cette heure est déjà passée",
          description: "Choisissez une heure à venir.",
          variant: "destructive",
        });
        return;
      }

      if (action === "schedule" && !date) {
        toast({
          title: "Erreur",
          description:
            "Choisissez le jour et l’heure d’envoi.",
          variant: "destructive",
        });
        return;
      }

      setIsLoading(true);
      setIsSubmitting(true);

      try {
        const donnees = {
          titreInterne: newsletterData.title.trim(),
          objetMail: newsletterData.subject.trim(),
          contenu: newsletterData.content,
          statut:
            action === "schedule"
              ? ("programme" as const)
              : ("brouillon" as const),
          dateProgrammee:
            action === "schedule" && date
              ? date.toISOString()
              : undefined,
        };
        const result = newsletter
          ? await updateNewsletter(newsletter.idNewsletter, donnees)
          : await createNewsletter(donnees);

        if (action === "send") {
          await sendNewsletter(result.data.idNewsletter);
        }

        toast({
          title:
            action === "draft"
              ? "Brouillon enregistré"
              : action === "send"
              ? "Envoi démarré"
              : "Newsletter programmée",
          description:
            action === "schedule"
              ? `Envoi prévu pour le ${format(date!, "PPP 'à' HH:mm", {
                  locale: fr,
                })}`
              : action === "send"
              ? "L'envoi se poursuit en arrière-plan. Suivez la progression."
              : "Opération réalisée avec succès",
        });

        // Redirection : vers la vue (progression) si envoi, sinon la liste.
        setTimeout(() => {
          if (action === "send") {
            router.push(`/admin/newsletter/view/${result.data.idNewsletter}`);
          } else {
            router.push("/admin/newsletter");
          }
          router.refresh();
        }, 1200);
      } catch (error: any) {
        toast({
          title: "Erreur",
          description:
            error.message ||
            "Une erreur est survenue lors de l’enregistrement",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
        setIsSubmitting(false);
      }
    },
    [newsletterData, date, validateForm, router],
  );

  // =========================
  // RENDER
  // =========================

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" asChild className="h-9 w-9">
            <Link href="/admin/newsletter">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              {newsletter ? "Modifier la newsletter" : "Nouvelle newsletter"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {prevue
                ? `Envoi prévu le ${format(prevue, "PPP 'à' HH:mm", { locale: fr })}`
                : "Envoyez-la tout de suite ou programmez son envoi"}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <Button
            variant="outline"
            onClick={() => handleSubmit("draft")}
            disabled={isLoading || isSubmitting}
            className="w-full sm:w-auto sm:min-w-[200px]"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Enregistrement...
              </>
            ) : (
              prevue ? "Annuler la programmation" : "Enregistrer comme brouillon"
            )}
          </Button>

          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                disabled={isLoading || isSubmitting}
                className="w-full sm:w-auto"
              >
                <Calendar className="h-4 w-4 mr-2" />
                {date
                  ? format(date, "d MMM 'à' HH:mm", { locale: fr })
                  : "Programmer"}
              </Button>
            </PopoverTrigger>

            <PopoverContent className="w-auto p-0" align="end">
              <CalendarComponent
                mode="single"
                selected={jour}
                onSelect={setJour}
                defaultMonth={jour}
                disabled={{ before: new Date() }}
                locale={fr}
                initialFocus
              />
              <div className="space-y-3 border-t p-3">
                <div className="flex items-center justify-between gap-3">
                  <Label htmlFor="heure-envoi">Heure d’envoi</Label>
                  <Input
                    id="heure-envoi"
                    type="time"
                    className="w-32"
                    value={heure}
                    onChange={(e) => setHeure(e.target.value)}
                  />
                </div>
                <Button
                  className="w-full"
                  onClick={() => handleSubmit("schedule")}
                  disabled={!date || isLoading || isSubmitting}
                >
                  Programmer l’envoi
                </Button>
              </div>
            </PopoverContent>
          </Popover>

          <Button
            onClick={() => handleSubmit("send")}
            disabled={isLoading || isSubmitting}
            className="w-full sm:w-auto"
          >
            <Send className="h-4 w-4 mr-2" />
            Envoyer maintenant
          </Button>
        </div>
      </div>

      {/* Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardContent className="p-6 space-y-4">
              <div className="space-y-2">
                <Label>
                  Titre interne <span className="text-destructive">*</span>
                </Label>
                <Input
                  name="title"
                  value={newsletterData.title}
                  onChange={handleChange}
                  disabled={isLoading}
                />
              </div>

              <div className="space-y-2">
                <Label>
                  Objet de l’email{" "}
                  <span className="text-destructive">*</span>
                </Label>
                <Input
                  name="subject"
                  value={newsletterData.subject}
                  onChange={handleChange}
                  disabled={isLoading}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <Tabs defaultValue="editor">
                <TabsList className="mb-4">
                  <TabsTrigger value="editor">
                    Éditeur
                  </TabsTrigger>
                  <TabsTrigger value="preview">
                    Aperçu
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="editor">
                  <BlogEditor
                    initialContent={newsletterData.content}
                    onChange={handleEditorChange}
                    disabled={isLoading}
                  />
                </TabsContent>

                <TabsContent value="preview">
                  <div className="prose prose-lg max-w-none dark:prose-invert min-h-[300px] border rounded-md p-4">
                    {newsletterData.content ? (
                      <div
                        dangerouslySetInnerHTML={{
                          __html: newsletterData.content,
                        }}
                      />
                    ) : (
                      <p className="text-muted-foreground">
                        L’aperçu apparaîtra ici…
                      </p>
                    )}
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
