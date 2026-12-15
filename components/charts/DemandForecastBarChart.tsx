"use client";

import React from "react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import type { DemandForecastRow } from "@/types";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";

interface DemandForecastBarChartProps {
  forecasts: DemandForecastRow[];
}

const chartConfig = {
  last7d: {
    label: "Last 7 Days",
    color: "var(--chart-2)",
  },
  next7d: {
    label: "Next 7-Day Forecast",
    color: "var(--chart-1)",
  },
} satisfies ChartConfig;

function compactProductLabel(name: string): string {
  return name
    .replace("Classic Strawberry Graham Cup", "Classic 12oz")
    .replace("Double Cream Blush Deluxe", "Deluxe 16oz")
    .replace("Graham Crunch Mini Cup", "Mini 8oz")
    .replace("Berry Blush Celebration Pack", "Bundle 6-Pack");
}

export const DemandForecastBarChart: React.FC<DemandForecastBarChartProps> = ({
  forecasts,
}) => {
  const chartData = forecasts.map((row) => ({
    shortName: compactProductLabel(row.productName),
    fullName: row.productName,
    last7d: row.last7dUnits,
    next7d: row.adjusted7dUnits || row.next7dPredictedUnits,
    dailyAvg: row.dailyMovingAvg,
    hasPromo:
      row.promoId !== null && row.adjusted7dUnits !== row.next7dPredictedUnits,
  }));

  if (chartData.length === 0) {
    return (
      <div className="bb-chart-strip">
        <div className="bb-chart-empty">
          No active product forecasts available yet.
        </div>
      </div>
    );
  }

  return (
    <div className="bb-chart-strip">
      <div className="bb-chart-strip-head">
        <span className="bb-chart-strip-title">
          7-Day Completed vs. Predicted Horizon (Cups)
        </span>
      </div>

      <ChartContainer
        config={chartConfig}
        height={215}
        aria-label="Product demand forecast bar chart"
      >
        <BarChart
          accessibilityLayer
          data={chartData}
          margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
        >
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="shortName"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={40}
            allowDecimals={false}
          />
          <ChartTooltip
            cursor={{ fill: "rgba(140, 29, 64, 0.05)" }}
            content={
              <ChartTooltipContent
                labelFormatter={(_label, payload) =>
                  String(payload[0]?.payload?.fullName ?? _label ?? "")
                }
                valueFormatter={(val) => `${val ?? 0} units`}
                footerRenderer={(row) =>
                  `Daily avg: ${Number(row.dailyAvg ?? 0).toFixed(1)}/d${
                    row.hasPromo ? " · Promo override" : ""
                  }`
                }
              />
            }
          />
          <ChartLegend content={<ChartLegendContent />} />
          <Bar
            dataKey="last7d"
            fill="var(--color-last7d)"
            radius={[4, 4, 0, 0]}
            maxBarSize={30}
          />
          <Bar
            dataKey="next7d"
            fill="var(--color-next7d)"
            radius={[4, 4, 0, 0]}
            maxBarSize={30}
          />
        </BarChart>
      </ChartContainer>
    </div>
  );
};
