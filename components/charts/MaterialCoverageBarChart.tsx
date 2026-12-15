"use client";

import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  XAxis,
  YAxis,
} from "recharts";
import type { MaterialGapRow } from "@/types";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";

interface MaterialCoverageBarChartProps {
  gaps: MaterialGapRow[];
}

const chartConfig = {
  barPct: {
    label: "7d Coverage",
    color: "var(--chart-3)",
  },
} satisfies ChartConfig;

function shortenMaterialName(name: string): string {
  return name
    .replace("Chilled Sweet Dairy Cream Filling", "Dairy Cream (kg)")
    .replace("Fresh Strawberry Compote & Slices", "Strawberries (kg)")
    .replace("Crushed Graham Crackers", "Graham Crust (kg)")
    .replace("Transparent PET Cups (12oz + Lids)", "12oz PET Cups")
    .replace("Transparent PET Deluxe Cups (16oz + Lids)", "16oz PET Cups")
    .replace("Transparent Mini Cups (8oz + Flat Lids)", "8oz Mini Cups")
    .replace("6-Cup Kraft Carrier Box & Ribbon", "6-Cup Carrier Box");
}

export const MaterialCoverageBarChart: React.FC<
  MaterialCoverageBarChartProps
> = ({ gaps }) => {
  const rows = gaps
    .filter((g) => g.requiredQty > 0)
    .map((g) => {
      const rawPct = Math.round((g.projectedAvailableQty / g.requiredQty) * 100);
      return {
        materialId: g.materialId,
        shortName: shortenMaterialName(g.materialName),
        fullName: g.materialName,
        unit: g.unit,
        requiredQty: g.requiredQty,
        projectedAvailableQty: g.projectedAvailableQty,
        shortageQty: g.shortageQty,
        rawPct,
        barPct: Math.min(200, Math.max(0, rawPct)),
        isShort: g.shortageQty > 0,
      };
    })
    .sort((a, b) => a.rawPct - b.rawPct);

  if (rows.length === 0) {
    return (
      <div className="bb-chart-strip">
        <div className="bb-chart-empty">
          No forecasted material requirements to chart yet.
        </div>
      </div>
    );
  }

  return (
    <div className="bb-chart-strip">
      <div className="bb-chart-strip-head">
        <span className="bb-chart-strip-title">
          % of 7-Day BOM Demand Covered (100% Dashed = Full Coverage)
        </span>
        <div className="bb-chart-legend" style={{ paddingTop: 0 }}>
          <span className="bb-chart-legend-item">
            <span className="bb-chart-dot" style={{ backgroundColor: "var(--chart-5)" }} />
            <span>Shortage (&lt; 100%)</span>
          </span>
          <span className="bb-chart-legend-item">
            <span className="bb-chart-dot" style={{ backgroundColor: "var(--chart-3)" }} />
            <span>Covered (&ge; 100%)</span>
          </span>
        </div>
      </div>

      <ChartContainer
        config={chartConfig}
        height={Math.max(210, rows.length * 36)}
        aria-label="Material demand coverage horizontal bar chart"
      >
        <BarChart
          accessibilityLayer
          data={rows}
          layout="vertical"
          margin={{ top: 6, right: 20, left: 6, bottom: 0 }}
        >
          <CartesianGrid horizontal={false} />
          <XAxis
            type="number"
            domain={[0, 200]}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v) => `${v}%`}
          />
          <YAxis
            dataKey="shortName"
            type="category"
            tickLine={false}
            axisLine={false}
            width={132}
          />
          <ReferenceLine
            x={100}
            stroke="var(--ink-secondary)"
            strokeDasharray="4 4"
            strokeWidth={1.25}
          />
          <ChartTooltip
            cursor={{ fill: "rgba(28, 21, 20, 0.04)" }}
            content={
              <ChartTooltipContent
                labelFormatter={(_l, p) => String(p[0]?.payload?.fullName ?? _l ?? "")}
                valueFormatter={(_val, _key, row) =>
                  `${Number(row?.rawPct ?? 0)}%`
                }
                footerRenderer={(row) => {
                  const unit = String(row.unit ?? "");
                  const shortage = Number(row.shortageQty ?? 0);
                  return `Req: ${row.requiredQty} ${unit} · Avail: ${row.projectedAvailableQty} ${unit}${
                    shortage > 0 ? ` · Short: ${shortage} ${unit}` : ""
                  }`;
                }}
              />
            }
          />
          <Bar dataKey="barPct" radius={[0, 4, 4, 0]} barSize={20}>
            {rows.map((entry) => (
              <Cell
                key={entry.materialId}
                fill={entry.isShort ? "var(--chart-5)" : "var(--chart-3)"}
              />
            ))}
          </Bar>
        </BarChart>
      </ChartContainer>
    </div>
  );
};
