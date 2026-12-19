"use client";

import { icone } from "@/lib/icones";
import type { ParametresSite } from "@/lib/parametres";
import { Card, CardContent } from "@/components/ui/card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";

/** Départements et leurs services, saisis dans les paramètres. */
export function DepartmentsSection({
  contenu,
}: {
  contenu: ParametresSite["apropos"];
}) {
  return (
    <section className="bg-muted/30 py-24">
      <div className="mx-auto max-w-7xl px-4 lg:px-8">
        <div className="mb-16 text-center">
          <h2 className="font-serif text-4xl font-bold tracking-tight">
            {contenu.departementsTitre}
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-pretty text-muted-foreground leading-relaxed">
            {contenu.departementsTexte}
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:gap-8">
          {contenu.departements.map((department, index) => {
            const DepartmentIcon = icone(department.icone);

            return (
              <Card
                key={department.nom}
                className="border-border/60 bg-background/90 shadow-sm transition-shadow hover:shadow-md"
              >
                <CardContent className="p-6">
                  <div className="mb-5 flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <DepartmentIcon className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold leading-tight">
                        {department.nom}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        {department.description}
                      </p>
                    </div>
                  </div>

                  <div className="mb-3 flex items-center justify-between">
                    <Badge variant="secondary" className="font-normal">
                      {department.services.length} service(s)
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      Département {index + 1}
                    </span>
                  </div>

                  <Accordion type="single" collapsible className="w-full">
                    {department.services.map((office) => {
                      const OfficeIcon = icone(office.icone);

                      return (
                        <AccordionItem
                          key={office.nom}
                          value={`${department.nom}-${office.nom}`}
                        >
                          <AccordionTrigger className="py-3 hover:no-underline">
                            <div className="flex items-center gap-3 text-left">
                              <span className="flex h-8 w-8 items-center justify-center rounded-md bg-muted text-muted-foreground">
                                <OfficeIcon className="h-4 w-4" />
                              </span>
                              <span className="font-medium">{office.nom}</span>
                            </div>
                          </AccordionTrigger>
                          <AccordionContent>
                            <p className="pl-11 pr-2 text-sm leading-relaxed text-muted-foreground">
                              {office.description}
                            </p>
                          </AccordionContent>
                        </AccordionItem>
                      );
                    })}
                  </Accordion>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
