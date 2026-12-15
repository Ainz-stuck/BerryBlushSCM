"use client";

import React, { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import type { OrderRecord } from "@/types";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";

interface SalesAnalyticsChartsProps {
  validCompleted: OrderRecord[];
  filteredSales: OrderRecord[];
  totalUnits: number;
  totalRev: number;
}

const dailyConfig = {
  units: {
    label: "Units Sold",
    color: "var(--chart-1)",
  },
  revenue: {
    label: "Revenue (PHP)",
    color: "var(--chart-1)",
  },
} satisfies ChartConfig;

const channelConfig = {
  units: {
    label: "Units Sold",
    color: "var(--chart-1)",
  },
} satisfies ChartConfig;

const manilaDateFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Manila",
});

const shortDateFmt = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "Asia/Manila",
});

export const SalesAnalyticsCharts: React.FC<SalesAnalyticsChartsProps> = ({
  validCompleted,
  filteredSales,
  totalUnits,
  totalRev,
}) => {
  const [activeMetric, setActiveMetric] = useState<"units" | "revenue">("units");

  const dailyData = useMemo(() => {
    const byDate = new Map<
      string,
      { dateKey: string; label: string; units: number; revenue: number; orders: number }
    >();
    for (const order of filteredSales) {
      const ts = new Date(order.fulfilledAt ?? order.createdAt);
      const dateKey = manilaDateFmt.format(ts);
      const prev = byDate.get(dateKey) ?? {
        dateKey,
        label: shortDateFmt.format(ts),
        units: 0,
        revenue: 0,
        orders: 0,
      };
      const orderUnits = order.items.reduce((s, i) => s + i.quantity, 0);
      prev.units += orderUnits;
      prev.revenue += order.totalAmount;
      prev.orders += 1;
      byDate.set(dateKey, prev);
    }
    return Array.from(byDate.values()).sort((a, b) =>
      a.dateKey.localeCompare(b.dateKey)
    );
  }, [filteredSales]);

  const channelData = useMemo(() => {
    const byChannel = new Map<
      string,
      { channel: string; units: number; revenue: number; orders: number }
    >();
    for (const order of validCompleted) {
      const prev = byChannel.get(order.channel) ?? {
        channel: order.channel,
        units: 0,
        revenue: 0,
        orders: 0,
      };
      prev.units += order.items.reduce((s, i) => s + i.quantity, 0);
      prev.revenue += order.totalAmount;
      prev.orders += 1;
      byChannel.set(order.channel, prev);
    }
    return Array.from(byChannel.values()).sort((a, b) => b.units - a.units);
  }, [validCompleted]);

  return (
    <div className="sales-charts-split">
      {/* Interactive Daily Sales Bar Chart */}
      <div className="bb-chart-card">
        <div className="bb-chart-interactive-head">
          <div className="bb-chart-interactive-titles">
            <h3 className="panel-title" style={{ fontSize: "17px" }}>
              Daily Completed Sales
            </h3>
            <span className="panel-subtitle">
              Fulfilled orders grouped by date (Asia/Manila)
            </span>
          </div>

          <div className="bb-chart-header-tabs" role="group" aria-label="Sales Chart Metric">
            <button
              type="button"
              className={`bb-chart-tab-btn ${activeMetric === "units" ? "is-active" : ""}`}
              onClick={() => setActiveMetric("units")}
            >
              <span className="bb-chart-tab-label">Units Sold</span>
              <span className="bb-chart-tab-val">{totalUnits.toLocaleString()}</span>
            </button>
            <button
              type="button"
              className={`bb-chart-tab-btn ${activeMetric === "revenue" ? "is-active" : ""}`}
              onClick={() => setActiveMetric("revenue")}
            >
              <span className="bb-chart-tab-label">Revenue</span>
              <span className="bb-chart-tab-val">&#8369;{totalRev.toLocaleString()}</span>
            </button>
          </div>
        </div>

        <div style={{ padding: "16px 18px 14px" }}>
          {dailyData.length === 0 ? (
            <div className="bb-chart-empty" style={{ height: "230px" }}>
              No fulfilled orders match your current filter.
            </div>
          ) : (
            <ChartContainer
              config={dailyConfig}
              height={230}
              aria-label="Daily completed sales bar chart"
            >
              <BarChart
                accessibilityLayer
                data={dailyData}
                margin={{ top: 8, right: 8, left: -8, bottom: 0 }}
              >
                <CartesianGrid vertical={false} />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={activeMetric === "revenue" ? 56 : 38}
                  tickFormatter={(v) =>
                    activeMetric === "revenue"
                      ? `₱${Number(v) >= 1000 ? `${(Number(v) / 1000).toFixed(0)}k` : v}`
                      : String(v)
                  }
                />
                <ChartTooltip
                  cursor={{ fill: "rgba(140, 29, 64, 0.05)" }}
                  content={
                    <ChartTooltipContent
                      labelFormatter={(_l, p) => String(p[0]?.payload?.dateKey ?? _l ?? "")}
                      valueFormatter={(val, key) =>
                        key === "revenue"
                          ? `₱${Number(val ?? 0).toLocaleString()}`
                          : `${val ?? 0} cups`
                      }
                      footerRenderer={(row) => `${row.orders} fulfilled order(s)`}
                    />
                  }
                />
                <Bar
                  dataKey={activeMetric}
                  fill={`var(--color-${activeMetric})`}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={36}
                />
              </BarChart>
            </ChartContainer>
          )}
        </div>
      </div>

      {/* Horizontal Bar Chart: Sales by Social Channel */}
      <div className="bb-chart-card">
        <div className="panel-header-bar">
          <div className="panel-header-titles">
            <h3 className="panel-title" style={{ fontSize: "17px" }}>
              Sales by Social Channel
            </h3>
            <span className="panel-subtitle">Staff-encoded request volume</span>
          </div>
        </div>

        <div style={{ padding: "16px 18px 14px" }}>
          {channelData.length === 0 ? (
            <div className="bb-chart-empty" style={{ height: "230px" }}>
              No completed channel data yet.
            </div>
          ) : (
            <ChartContainer
              config={channelConfig}
              height={230}
              aria-label="Sales by social channel bar chart"
            >
              <BarChart
                accessibilityLayer
                data={channelData}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 4, bottom: 0 }}
              >
                <CartesianGrid horizontal={false} />
                <XAxis type="number" tickLine={false} axisLine={false} />
                <YAxis
                  dataKey="channel"
                  type="category"
                  tickLine={false}
                  axisLine={false}
                  width={102}
                />
                <ChartTooltip
                  cursor={{ fill: "rgba(140, 29, 64, 0.05)" }}
                  content={
                    <ChartTooltipContent
                      valueFormatter={(val) => `${val ?? 0} cups`}
                      footerRenderer={(row) =>
                        `₱${Number(row.revenue ?? 0).toLocaleString()} (${row.orders} orders)`
                      }
                    />
                  }
                />
                <Bar
                  dataKey="units"
                  fill="var(--color-units)"
                  radius={[0, 4, 4, 0]}
                  barSize={22}
                />
              </BarChart>
            </ChartContainer>
          )}
        </div>
      </div>
    </div>
  );
};
