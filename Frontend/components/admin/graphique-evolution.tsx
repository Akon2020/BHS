"use client";

import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  type ChartConfig,
} from "@/components/ui/chart";

export interface PointEvolution {
  /** Libellé de l'axe. */
  label: string;
  valeur: number;
  /** Titre et précisions de l'infobulle. */
  titre: string;
  detail?: string;
}

interface GraphiqueEvolutionProps {
  /** Décrit la courbe, pour les lecteurs d'écran et le tableau. */
  titre: string;
  unite: string;
  points: PointEvolution[];
}

const nombre = (n: number) => n.toLocaleString("fr-FR");

/** Évolution d'une mesure dans le temps, avec ses données en tableau. */
export function GraphiqueEvolution({
  titre,
  unite,
  points,
}: GraphiqueEvolutionProps) {
  const config = {
    valeur: { label: unite, color: "var(--primary)" },
  } satisfies ChartConfig;

  return (
    <figure aria-label={titre}>
      <ChartContainer config={config} className="aspect-auto h-64 w-full">
        <AreaChart
          data={points}
          margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
        >
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tickMargin={10}
            minTickGap={32}
          />
          <YAxis
            width={44}
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
            tickFormatter={nombre}
          />
          <ChartTooltip
            content={({ active, payload }) => {
              const p = payload?.[0]?.payload as PointEvolution | undefined;
              if (!active || !p) return null;
              return (
                <div className="rounded-xl border bg-popover px-3 py-2 text-popover-foreground shadow-md">
                  <p className="text-xs text-muted-foreground">{p.titre}</p>
                  <p className="text-sm font-semibold tabular-nums">
                    {nombre(p.valeur)} {unite}
                  </p>
                  {p.detail && (
                    <p className="text-xs text-muted-foreground">{p.detail}</p>
                  )}
                </div>
              );
            }}
          />
          <Area
            dataKey="valeur"
            type="linear"
            stroke="var(--color-valeur)"
            strokeWidth={2}
            fill="var(--color-valeur)"
            fillOpacity={0.1}
            isAnimationActive={false}
            activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--card)" }}
          />
        </AreaChart>
      </ChartContainer>
      <details className="mt-2 text-sm">
        <summary className="inline-flex min-h-9 cursor-pointer items-center text-muted-foreground hover:text-foreground">
          Voir les données en tableau
        </summary>
        <div className="mt-2 max-h-64 overflow-y-auto rounded-xl border">
          <table className="w-full">
            <caption className="sr-only">{titre}</caption>
            <tbody className="divide-y">
              {points.map((p) => (
                <tr key={p.titre}>
                  <th scope="row" className="px-3 py-2 text-left font-normal">
                    {p.titre}
                  </th>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {nombre(p.valeur)} {unite}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}

interface RepartitionProps {
  titre: string;
  lignes: { label: string; valeur: number; detail?: string }[];
  vide: string;
}

/** Classement en barres horizontales, chaque valeur étant écrite. */
export function Repartition({ titre, lignes, vide }: RepartitionProps) {
  const max = Math.max(...lignes.map((l) => l.valeur), 1);
  return (
    <section className="rounded-2xl border bg-card p-5">
      <h2 className="font-semibold">{titre}</h2>
      {lignes.length ? (
        <ul className="mt-4 space-y-3">
          {lignes.map((l) => (
            <li key={l.label} title={l.detail}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="min-w-0 truncate">{l.label}</span>
                <span className="shrink-0 font-medium tabular-nums">
                  {nombre(l.valeur)}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${Math.max((l.valeur / max) * 100, 1)}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-sm text-muted-foreground">{vide}</p>
      )}
    </section>
  );
}
